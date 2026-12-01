#!/usr/bin/env python3
"""Prepare a local writing corpus from the files supplied on the command line."""

import argparse
import hashlib
import json
import os
import random
import re
import sys
from datetime import datetime, timezone

MIN_TRAIN_CHARS = 200
MAX_TRAIN_CHARS = 4000
MIN_CODEX_CHARS = 80
CONTEXT_TRIM = 600
KEEP_MIN, KEEP_MAX = 600, 800
CODEX_TARGET = 300
VALID_FRAC = 0.10
REPLAY_FRAC = 0.25
SEED = 20260806

# \b before sk- so prose like "task-b" does not trip it; otherwise the
# patterns are as specified, case-insensitive, drop the whole row on match.
SECRET_RE = re.compile(
    r"(\bsk-[A-Za-z0-9]|api[_-]?key|password|token=|BEGIN PRIVATE KEY)",
    re.IGNORECASE,
)

# Chronicle guard: journal `detail` fields are Claude-authored third-person
# summaries, not Alex's typed words. Only admit entries that read first-person.
FIRST_PERSON_RE = re.compile(r"^(i|i'm|im|we|my|so|ok|okay|yo|man|dude|honestly|note to self)\b", re.IGNORECASE)
THIRD_PERSON_RE = re.compile(r"^(alex|claude|chose|mentioned|evaluated|decided|explored|built|used|prioritized)\b", re.IGNORECASE)


def norm_hash(text):
    norm = re.sub(r"\s+", " ", text.lower()).strip()[:200]
    return hashlib.sha1(norm.encode("utf-8")).hexdigest()


def month_of(ts):
    return datetime.fromtimestamp(ts, tz=timezone.utc).strftime("%Y-%m")


def part_text(parts):
    if not isinstance(parts, list):
        return ""
    return "\n".join(p for p in parts if isinstance(p, str)).strip()


def node_text(msg):
    content = msg.get("content") or {}
    if not isinstance(content, dict):
        return ""
    ctype = content.get("content_type")
    if ctype in ("text", "multimodal_text"):
        return part_text(content.get("parts"))
    return ""


def canonical_chain(conv):
    """Walk current_node -> root via parents; fall back to time-sorted nodes."""
    mapping = conv.get("mapping") or {}
    chain = []
    nid = conv.get("current_node")
    seen = set()
    while nid and nid in mapping and nid not in seen:
        seen.add(nid)
        chain.append(mapping[nid])
        nid = mapping[nid].get("parent")
    if chain:
        return list(reversed(chain))
    nodes = [n for n in mapping.values() if n.get("message")]
    nodes.sort(key=lambda n: (n["message"].get("create_time") or 0))
    return nodes


def mine_shards(shard_paths, since_ts=None):
    """Yield candidate dicts for every authored user message."""
    candidates = []
    n_convs = 0
    n_user_msgs = 0
    for path in sorted(shard_paths):
        try:
            with open(path) as f:
                shard = json.load(f)
        except (json.JSONDecodeError, OSError) as e:
            print(f"  WARN: skipping shard {os.path.basename(path)}: {e}", file=sys.stderr)
            continue
        for conv in shard:
            n_convs += 1
            conv_ts = conv.get("create_time") or 0
            title = (conv.get("title") or "").strip() or "untitled conversation"
            last_assistant = None
            for node in canonical_chain(conv):
                msg = node.get("message")
                if not msg:
                    continue
                meta = msg.get("metadata") or {}
                if meta.get("is_visually_hidden_from_conversation"):
                    continue
                role = (msg.get("author") or {}).get("role")
                text = node_text(msg)
                if not text:
                    continue
                if role == "assistant":
                    last_assistant = text
                    continue
                if role != "user":
                    continue
                n_user_msgs += 1
                ts = msg.get("create_time") or conv_ts
                if since_ts and ts <= since_ts:
                    continue
                context = (last_assistant or title)[:CONTEXT_TRIM].strip() or title
                candidates.append({
                    "text": text,
                    "context": context,
                    "ts": ts,
                    "month": month_of(ts),
                    "source": "shard",
                })
    return candidates, n_convs, n_user_msgs


def mine_chronicle(chronicle, since_ts=None):
    """Chronicle deposits, gated on first-person authorship (see guard note)."""
    candidates = []
    n_entries = 0
    n_rejected_voice = 0
    if chronicle is None:
        return candidates, 0, 0
    with open(chronicle) as f:
        for line in f:
            line = line.strip()
            if not line:
                continue
            try:
                e = json.loads(line)
            except json.JSONDecodeError:
                continue
            n_entries += 1
            ts = e.get("ts") or 0
            if since_ts and ts <= since_ts:
                continue
            detail = (e.get("detail") or "").strip()
            if not detail:
                continue
            if THIRD_PERSON_RE.match(detail) or not FIRST_PERSON_RE.match(detail):
                n_rejected_voice += 1
                continue
            candidates.append({
                "text": detail,
                "context": (e.get("title") or "chronicle deposit").strip()[:CONTEXT_TRIM],
                "ts": ts,
                "month": month_of(ts),
                "source": "chronicle",
            })
    return candidates, n_entries, n_rejected_voice


def apply_filters(candidates, min_chars, max_chars, seen_hashes):
    kept = []
    n_len = n_secret = n_dup = 0
    for c in candidates:
        n = len(c["text"])
        if n < min_chars or (max_chars and n > max_chars):
            n_len += 1
            continue
        if SECRET_RE.search(c["text"]) or SECRET_RE.search(c["context"]):
            n_secret += 1
            continue
        h = norm_hash(c["text"])
        if h in seen_hashes:
            n_dup += 1
            continue
        seen_hashes.add(h)
        kept.append(c)
    return kept, n_len, n_secret, n_dup


def score_all(candidates):
    if not candidates:
        return
    ts_lo = min(c["ts"] for c in candidates)
    ts_hi = max(c["ts"] for c in candidates)
    span = (ts_hi - ts_lo) or 1.0
    for c in candidates:
        len_norm = min(len(c["text"]), 2000) / 2000.0
        rec_norm = (c["ts"] - ts_lo) / span
        c["score"] = 0.5 * len_norm + 0.5 * rec_norm


def stratify(candidates, lo, hi):
    """Per-month cap so no single month dominates; land total in [lo, hi]."""
    by_month = {}
    for c in candidates:
        by_month.setdefault(c["month"], []).append(c)
    for month in by_month:
        by_month[month].sort(key=lambda c: c["score"], reverse=True)
    cap = 1
    while sum(min(len(v), cap) for v in by_month.values()) < lo:
        cap += 1
        if cap > len(candidates):
            break
    kept = []
    for month in sorted(by_month):
        kept.extend(by_month[month][:cap])
    if len(kept) > hi:
        kept.sort(key=lambda c: c["score"], reverse=True)
        kept = kept[:hi]
    return kept, cap, {m: min(len(v), cap) for m, v in sorted(by_month.items())}


def pick_codex(candidates, target):
    """Round-robin across months, best-scored first within each month."""
    by_month = {}
    for c in candidates:
        by_month.setdefault(c["month"], []).append(c)
    for month in by_month:
        by_month[month].sort(key=lambda c: c["score"], reverse=True)
    picked = []
    idx = 0
    months = sorted(by_month)
    while len(picked) < target:
        advanced = False
        for m in months:
            if idx < len(by_month[m]):
                picked.append(by_month[m][idx])
                advanced = True
                if len(picked) >= target:
                    break
        if not advanced:
            break
        idx += 1
    picked.sort(key=lambda c: c["ts"])
    return picked


def to_pair(c):
    return {"messages": [
        {"role": "user", "content": c["context"]},
        {"role": "assistant", "content": c["text"]},
    ]}


def write_jsonl(path, rows):
    with open(path, "w") as f:
        for r in rows:
            f.write(json.dumps(r, ensure_ascii=False) + "\n")


def read_jsonl(path):
    if not os.path.exists(path):
        return []
    with open(path) as f:
        return [json.loads(line) for line in f if line.strip()]


def write_codex(picked, path):
    with open(path, "w") as f:
        f.write("# codex-samples: stratified raw authored messages\n")
        f.write("# one block per message; month headers; chronological within month\n\n")
        current = None
        for c in picked:
            if c["month"] != current:
                current = c["month"]
                f.write(f"\n{'=' * 60}\n## {current}\n{'=' * 60}\n\n")
            day = datetime.fromtimestamp(c["ts"], tz=timezone.utc).strftime("%Y-%m-%d")
            f.write(f"--- [{day}] ({len(c['text'])} chars)\n{c['text']}\n\n")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--incremental", action="store_true",
                    help="mine only content newer than last run; mix 25%% replay of previous train set")
    ap.add_argument("--shard", action="append", default=[], help="Path to one input export shard. Repeat for more.")
    ap.add_argument("--journal", help="Path to an optional Chronicle-format input.")
    ap.add_argument("--out", required=True, help="New output directory, or prior output for an incremental run.")
    args = ap.parse_args()
    if not args.shard and not args.journal:
        ap.error("supply at least one --shard or --journal")
    out = args.out
    train = os.path.join(out, "train.jsonl")
    valid = os.path.join(out, "valid.jsonl")
    codex = os.path.join(out, "codex-samples.txt")
    state_file = os.path.join(out, "prep-state.json")

    if not args.incremental:
        os.makedirs(out, exist_ok=False)
    random.seed(SEED)

    since_ts = None
    prev_train = []
    if args.incremental:
        if not os.path.exists(state_file):
            print("ERROR: --incremental needs a prior full run (no prep-state.json)", file=sys.stderr)
            sys.exit(1)
        with open(state_file) as f:
            state = json.load(f)
        since_ts = state["watermark_ts"]
        prev_train = read_jsonl(train)
        print(f"incremental: mining content newer than {datetime.fromtimestamp(since_ts, tz=timezone.utc).isoformat()}")

    shard_cands, n_convs, n_user_msgs = mine_shards(args.shard, since_ts)
    chron_cands, n_chron, n_chron_rejected = mine_chronicle(args.journal, since_ts)
    mined = shard_cands + chron_cands
    print(f"mined: {n_convs} conversations, {n_user_msgs} authored user messages, "
          f"{len(shard_cands)} shard candidates{' (after watermark)' if since_ts else ''}")
    print(f"chronicle: {n_chron} entries, {len(chron_cands)} first-person deposits admitted, "
          f"{n_chron_rejected} rejected as summary-voice")

    # Training candidates
    seen = set()
    train_cands, n_len, n_secret, n_dup = apply_filters(mined, MIN_TRAIN_CHARS, MAX_TRAIN_CHARS, seen)
    print(f"training filter: {n_len} outside [{MIN_TRAIN_CHARS},{MAX_TRAIN_CHARS}] chars, "
          f"{n_secret} secret-like, {n_dup} near-dup -> {len(train_cands)} candidates")
    score_all(train_cands)

    n_new_rows = 0
    if args.incremental:
        new_pairs = [to_pair(c) for c in sorted(train_cands, key=lambda c: c["score"], reverse=True)]
        n_new_rows = len(new_pairs)
        n_replay = int(len(prev_train) * REPLAY_FRAC)
        replay = random.sample(prev_train, min(n_replay, len(prev_train)))
        rows = new_pairs + replay
        random.shuffle(rows)
        if not new_pairs:
            print("incremental: no new rows; leaving train.jsonl/valid.jsonl untouched")
        else:
            write_jsonl(train, rows)
            print(f"incremental: {len(new_pairs)} new pairs + {len(replay)} replay "
                  f"({int(REPLAY_FRAC*100)}% of previous {len(prev_train)}) -> {len(rows)} train rows")
    else:
        kept, cap, month_counts = stratify(train_cands, KEEP_MIN, KEEP_MAX)
        print(f"stratified: per-month cap {cap}, kept {len(kept)} across {len(month_counts)} months")
        print("per-month:", json.dumps(month_counts))
        rows = [to_pair(c) for c in kept]
        n_new_rows = len(rows)
        random.shuffle(rows)
        n_valid = max(1, int(len(rows) * VALID_FRAC))
        write_jsonl(valid, rows[:n_valid])
        write_jsonl(train, rows[n_valid:])
        print(f"split: {len(rows) - n_valid} train / {n_valid} valid")

    # Codex samples (full mode only; the codex is authored once)
    if not args.incremental:
        codex_seen = set()
        codex_cands, _, c_secret, c_dup = apply_filters(mined, MIN_CODEX_CHARS, 0, codex_seen)
        score_all(codex_cands)
        picked = pick_codex(codex_cands, CODEX_TARGET)
        write_codex(picked, codex)
        print(f"codex-samples: {len(picked)} messages ({c_secret} secret-like, {c_dup} dup dropped)")

    watermark = max((c["ts"] for c in mined), default=since_ts or 0)
    state = {
        "watermark_ts": watermark,
        "last_run_utc": datetime.now(tz=timezone.utc).isoformat(),
        "mode": "incremental" if args.incremental else "full",
        "new_rows": n_new_rows,
        "train_rows": sum(1 for _ in open(train)) if os.path.exists(train) else 0,
        "valid_rows": sum(1 for _ in open(valid)) if os.path.exists(valid) else 0,
    }
    with open(state_file, "w") as f:
        json.dump(state, f, indent=2)
    print(f"state -> {state_file}")


if __name__ == "__main__":
    main()
