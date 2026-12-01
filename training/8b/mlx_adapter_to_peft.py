#!/usr/bin/env python3
"""Convert an mlx_lm LoRA adapter to PEFT layout for llama.cpp's convert_lora_to_gguf.py.

mlx_lm stores lora_a (in, r) / lora_b (r, out) and applies y += scale * (x @ a @ b).
PEFT stores lora_A.weight (r, in) / lora_B.weight (out, r) and applies
delta = (alpha/r) * B @ A. So: A = a.T, B = b.T, alpha = scale * r.
Both produce delta_W = scale * (b.T @ a.T) - verified against mlx_lm 0.29.1 fuse().

Supply the source adapter directory and a new destination directory.
"""

import json
import os
import re
import sys

import torch
from safetensors.torch import load_file, save_file

BASE_MODEL = "Qwen/Qwen3-8B"


def main():
    src_dir, dst_dir = sys.argv[1], sys.argv[2]
    src = os.path.join(src_dir, "adapters.safetensors")
    tensors = load_file(src)

    mlx_cfg = {}
    cfg_path = os.path.join(src_dir, "adapter_config.json")
    if os.path.exists(cfg_path):
        with open(cfg_path) as f:
            mlx_cfg = json.load(f)
    lp = mlx_cfg.get("lora_parameters", {})
    rank = lp.get("rank", 8)
    scale = lp.get("scale", 2.0)

    out = {}
    modules = set()
    for name, t in tensors.items():
        m = re.match(r"(?:model\.)?(.+)\.(lora_a|lora_b)$", name)
        if not m:
            print(f"WARN: unrecognized tensor key {name!r}; skipping", file=sys.stderr)
            continue
        base, kind = m.groups()
        modules.add(base.rsplit(".", 1)[-1])
        peft_kind = "lora_A" if kind == "lora_a" else "lora_B"
        key = f"base_model.model.model.{base}.{peft_kind}.weight"
        out[key] = t.T.contiguous().to(torch.float32)

    if not out:
        print("ERROR: no lora tensors found - key layout changed?", file=sys.stderr)
        sys.exit(1)

    os.makedirs(dst_dir, exist_ok=False)
    save_file(out, os.path.join(dst_dir, "adapter_model.safetensors"))
    peft_cfg = {
        "peft_type": "LORA",
        "base_model_name_or_path": BASE_MODEL,
        "r": rank,
        "lora_alpha": scale * rank,
        "lora_dropout": 0.0,
        "target_modules": sorted(modules),
        "task_type": "CAUSAL_LM",
        "bias": "none",
    }
    with open(os.path.join(dst_dir, "adapter_config.json"), "w") as f:
        json.dump(peft_cfg, f, indent=2)
    print(f"{len(out)} tensors ({len(out) // 2} A/B pairs), rank {rank}, "
          f"alpha {scale * rank} -> {dst_dir}")


if __name__ == "__main__":
    main()
