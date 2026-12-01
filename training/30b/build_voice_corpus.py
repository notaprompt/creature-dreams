#!/usr/bin/env python3
"""Prepare chat pairs from one supplied export and optional authored Markdown files."""
import argparse
import hashlib
import json
import os
import re

MIN_CHARS = 200            # below this it is a directive, not prose
MAX_CHARS = 6000
CTX_CHARS = 1500

FENCE = re.compile(r"```.*?```", re.S)
INLINE = re.compile(r"`[^`\n]{40,}`")
URLS = re.compile(r"https?://\S+")
# a turn that is mostly a paste: long runs of non-prose lines
PASTEY = re.compile(r"^(\s*[\[\{<]|\s*[-*+]\s|\s{4,}\S|\w+\s*[:=]\s*\S)")
# commands / directives rather than prose
DIRECTIVE = re.compile(r"^\s*(do|go|run|build|fix|make|add|write|check|show|give|"
                       r"use|try|start|stop|kill|swap|wire|ship|push|open|read)\b", re.I)


def norm(s):
    return re.sub(r"\s+", " ", s).strip().lower()


def prose_ratio(t):
    """Fraction of lines that look like sentences rather than structure."""
    lines = [l for l in t.splitlines() if l.strip()]
    if not lines:
        return 0.0
    good = sum(1 for l in lines if not PASTEY.match(l))
    return good / len(lines)


def clean(t):
    t = FENCE.sub(" ", t)
    t = INLINE.sub(" ", t)
    t = URLS.sub(" ", t)
    return re.sub(r"\n{3,}", "\n\n", t).strip()


def keep(t):
    if not (MIN_CHARS <= len(t) <= MAX_CHARS):
        return False
    if prose_ratio(t) < 0.6:
        return False
    if DIRECTIVE.match(t) and len(t) < 400:
        return False
    letters = sum(c.isalpha() or c.isspace() for c in t)
    return letters / max(len(t), 1) >= 0.75


def from_claude_export(export):
    out = []
    if export is None:
        return out
    with open(export, encoding="utf-8") as source:
        convs = json.load(source)
    for c in convs:
        msgs = c.get("chat_messages") or []
        prev_assistant = ""
        for m in msgs:
            who = (m.get("sender") or "").lower()
            txt = m.get("text") or ""
            if not txt:
                blocks = m.get("content") or []
                txt = " ".join(b.get("text", "") for b in blocks
                               if isinstance(b, dict) and b.get("type") == "text")
            txt = clean(txt)
            if who == "assistant":
                prev_assistant = txt
            elif who == "human" and keep(txt):
                out.append({"ctx": prev_assistant[-CTX_CHARS:], "target": txt,
                            "src": "claude-export"})
    return out


def from_essays(files):
    """Passages from supplied long-form writing."""
    out, seen = [], set()
    for p in files:
        try:
            raw = open(p, encoding="utf-8", errors="replace").read()
        except OSError:
            continue
        if raw.lstrip().startswith("---"):          # strip frontmatter
            parts = raw.split("---", 2)
            raw = parts[2] if len(parts) > 2 else raw
        body = clean(raw)
        # split into paragraph groups so each sample is a coherent passage
        paras = [x.strip() for x in body.split("\n\n") if len(x.strip()) >= MIN_CHARS]
        for para in paras:
            if not keep(para):
                continue
            h = hashlib.sha1(norm(para).encode()).hexdigest()
            if h in seen:
                continue
            seen.add(h)
            out.append({"ctx": "", "target": para[:MAX_CHARS], "src": "essay"})
    return out


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--chat-export", help="A conversation export whose human turns you authored.")
    parser.add_argument("--essay", action="append", default=[], help="One authored Markdown file. Repeat for more.")
    parser.add_argument("--out", required=True, help="A new directory for the data split.")
    args = parser.parse_args()
    if not args.chat_export and not args.essay:
        parser.error("supply --chat-export or --essay")
    output = args.out
    rows = from_claude_export(args.chat_export) + from_essays(args.essay)
    # dedup on the target text
    seen, uniq = set(), []
    for r in rows:
        h = hashlib.sha1(norm(r["target"]).encode()).hexdigest()
        if h in seen:
            continue
        seen.add(h)
        uniq.append(r)

    by_src = {}
    for r in uniq:
        by_src[r["src"]] = by_src.get(r["src"], 0) + 1
    chars = sum(len(r["target"]) for r in uniq)
    print(f"samples: {len(uniq)}   by source: {by_src}")
    print(f"Authored target text: {chars/1e6:.2f}M chars  ~{chars/4/1000:.0f}k tokens")

    # deterministic split; hash-based so re-runs are stable
    def bucket(r):
        return int(hashlib.sha1(norm(r["target"]).encode()).hexdigest(), 16) % 100
    train = [r for r in uniq if bucket(r) < 90]
    valid = [r for r in uniq if 90 <= bucket(r) < 95]
    test = [r for r in uniq if bucket(r) >= 95]

    os.makedirs(output, exist_ok=False)
    for name, part in (("train", train), ("valid", valid), ("test", test)):
        with open(os.path.join(output, f"{name}.jsonl"), "w", encoding="utf-8") as f:
            for r in part:
                user = r["ctx"] or "Write in your own voice."
                f.write(json.dumps({"messages": [
                    {"role": "user", "content": user},
                    {"role": "assistant", "content": r["target"]},
                ]}, ensure_ascii=False) + "\n")
        print(f"  {name:<6} {len(part):>5}  -> {output}/{name}.jsonl")
    print("\nheld-out test set is never trained on; it is the blind-voice-test material.")


if __name__ == "__main__":
    main()
