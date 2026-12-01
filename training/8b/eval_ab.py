#!/usr/bin/env python3
"""Generate a blind base/adapter comparison from supplied validation data."""

import argparse
import codecs
import json
import os
import random
import sys

N_ITEMS = 20
MAX_TOKENS = 300
SEED = 20260806


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--model", required=True, help="Local copy of the base model.")
    parser.add_argument("--valid", required=True, help="Held-out chat pairs.")
    parser.add_argument("--adapter", required=True, help="Directory containing the evaluated adapter.")
    parser.add_argument("--out", required=True, help="New Markdown grading sheet.")
    args = parser.parse_args()
    if not os.path.isdir(args.model):
        parser.error("--model must be a local directory")
    if not os.path.exists(os.path.join(args.adapter, "adapters.safetensors")):
        print(f"ERROR: no adapter at {args.adapter}/adapters.safetensors -- train first", file=sys.stderr)
        sys.exit(1)

    from mlx_lm import load, generate
    from mlx_lm.sample_utils import make_sampler

    random.seed(SEED)
    with open(args.valid) as f:
        rows = [json.loads(line) for line in f if line.strip()]
    items = random.sample(rows, min(N_ITEMS, len(rows)))
    contexts = [r["messages"][0]["content"] for r in items]
    sampler = make_sampler(temp=0.7, top_p=0.95)

    def run_pass(adapter_path, label):
        print(f"loading {args.model} ({label})...")
        model, tokenizer = load(args.model, adapter_path=adapter_path)
        outs = []
        for i, ctx in enumerate(contexts):
            prompt = tokenizer.apply_chat_template(
                [{"role": "user", "content": ctx}],
                add_generation_prompt=True,
                enable_thinking=False,
            )
            text = generate(model, tokenizer, prompt=prompt,
                            max_tokens=MAX_TOKENS, sampler=sampler)
            outs.append(text.strip())
            print(f"  {label} {i + 1}/{len(contexts)}")
        del model
        return outs

    base_outs = run_pass(None, "base")
    tuned_outs = run_pass(args.adapter, "adapter")

    key_lines = []
    with open(args.out, "x") as f:
        f.write("# Voice adapter blind A/B - grading sheet\n\n")
        f.write("For each item: read the context, then A and B. Mark which one\n")
        f.write("sounds like YOU. Answer key (rot13) at the bottom - grade all\n")
        f.write("items before decoding.\n\n")
        for i, ctx in enumerate(contexts):
            tuned_is_a = random.random() < 0.5
            a, b = (tuned_outs[i], base_outs[i]) if tuned_is_a else (base_outs[i], tuned_outs[i])
            key_lines.append(f"item {i + 1}: adapter = {'A' if tuned_is_a else 'B'}")
            f.write(f"---\n\n## Item {i + 1}\n\n")
            f.write(f"**Context:**\n\n> {ctx[:400].replace(chr(10), chr(10) + '> ')}\n\n")
            f.write(f"**A:**\n\n{a}\n\n**B:**\n\n{b}\n\n")
            f.write("**Your pick (sounds like me):**  [ ] A   [ ] B   [ ] neither\n\n")
        f.write("---\n\n## Answer key (rot13)\n\n```\n")
        f.write(codecs.encode("\n".join(key_lines), "rot_13"))
        f.write("\n```\n")
    print(f"grading sheet -> {args.out}")


if __name__ == "__main__":
    main()
