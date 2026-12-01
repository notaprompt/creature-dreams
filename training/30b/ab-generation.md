# How I compared the adapter with the base

Both models received the same held-out prompt. The code randomized which answer appeared on the left. The answer key and original reply were written to the local grader record.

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
