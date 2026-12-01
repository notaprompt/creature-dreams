# How I compared the adapter with the base

The generator took a prompt from the test split and ran the same base model twice, once with the adapter loaded. It randomized which reply appeared as A and stored the key and the original reply in the local grader record.

The original generator checked for the step-300 checkpoint, then passed the **adapter directory** to generation. That leaves the checkpoint actually loaded ambiguous. I would pin the file explicitly before drawing a conclusion about step 300.

Excerpt from `lora/ab_generate.py` at `cbe3687`.

```python
msgs = r.get("messages") or []
prompt = (msgs[0].get("content") or "").strip()
truth = (msgs[-1].get("content") or "").strip()
if not prompt:
    continue
print(f"  [{i+1}/{len(rows)}] generating…", flush=True)
base = gen(prompt, None)
tuned = gen(prompt, ADAPTER)
flip = rng.random() < 0.5          # which side shows first
fh.write(json.dumps({
    "i": i, "prompt": prompt, "truth": truth,
    "A": tuned if flip else base,
    "B": base if flip else tuned,
    "A_is": "v1" if flip else "base",   # hidden from the picker
}, ensure_ascii=False) + "\n")
fh.flush()
```
