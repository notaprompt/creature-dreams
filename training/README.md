# Teaching the model my voice

I tried LoRA because I wanted to find out how much of my writing a local model could learn from examples. I could test it directly by putting two replies to the same prompt side by side and hiding which one used the adapter.

![The two paths through curriculum and training](../maps/training.svg)

| Run | Settings | What happened |
| --- | --- | --- |
| Qwen3 30B-A3B v1 | 4-bit, 8 layers, rank 8, scale 20, fixed learning rate 0.00005, 600 steps | The runner notes record validation loss of 2.701 at step 300. Training loss rose from 3.28 to 6.82 by step 540. |
| Qwen3 30B-A3B v2 | 4-bit, 16 layers, rank 8, scale 20, cosine schedule with 40 warmup steps, peak 0.00001, 400 steps | Training loss first showed NaN at step 90. Validation first showed NaN at 100 and every later evaluation through 400. The run still wrote an adapter. |
| Qwen3 8B | 4-bit, reduced 8-layer profile, rank 8, scale 2, fixed learning rate 0.00001, 600 steps | Validation loss fell from 3.098 to 2.575. The lowest reading was 2.335 at step 200. My note after the blind comparison says “wrong corpus register.” |

For the 30B run, I used my own turns as completion targets, with the preceding assistant turn as context. I masked the prompt during training. On the 8B run, the preparation script also admitted journal entries that looked like first-person writing. A first-person sentence or a user-role tag can still contain somebody else's words. I would check who wrote each passage before spending another night training on it.

ForgeFrame could emit candidate training pairs from recorded experience. The voice trainer read from my writing pipeline. I never connected the two or promoted a trained voice adapter into everyday use.

**Read the evidence.** The 30B v1 figures come from the original runner's retrospective. The other two curves are numeric excerpts of the recorded runs. The 8B file starts at the full run, after the smoke tests. The 30B JSON files preserve the two runs' saved settings with portable paths. The 8B YAML is the base recipe. Its reduced profile overrode batch size and layer count. [30B v2 losses](30b/v2-loss.txt) · [8B validation](8b/val-curve.txt) · [30B blind comparison excerpt](30b/ab-generation.md) · [8B blind comparison](8b/eval_ab.py)

**Read the code.** Start with the corpus builders and follow one sample into the assistant slot of an MLX chat pair. Each accepts explicitly named input files and an output directory. The shell scripts expose the manual training commands from those experiments. Running one requires Apple Silicon, a compatible local MLX-LM installation, a local base model, prepared train and validation splits, and a fresh output path. The original machine handled scheduling, GPU leases and process management separately. The conversion script shows the planned MLX to PEFT step. [30B corpus](30b/build_voice_corpus.py) · [8B corpus](8b/prep.py) · [30B runner](30b/train.sh) · [8B runner](8b/train.sh) · [Conversion](8b/mlx_adapter_to_peft.py)

Source snapshot for the scripts and YAML is CREATURE at `cbe3687`. This package contains the experiment code and the loss measurements. Reproducing the original runs would require the private corpora and the model snapshots used at the time.
