# Teaching the model my voice

I tried LoRA because I wanted a local model to sound like me. The 8B run got better at predicting text from the held-out conversations. Then I read the base and tuned replies side by side with the labels hidden. I recognized the formal voice I use when I talk to a chatbot. I'd let one setting stand in for my voice everywhere.

![The two paths through curriculum and training](../maps/training.svg)

| Run | Settings | What happened |
| --- | --- | --- |
| Qwen3 30B-A3B v1 | 4-bit base, LoRA on 8 layers, rank 8, scale 20, fixed learning rate 0.00005, 600 steps configured | The runner notes record validation loss of 2.701 at step 300. Training loss rose from 3.28 to 6.82 by step 540. |
| Qwen3 30B-A3B v2 | 4-bit base, LoRA on 16 layers, rank 8, scale 20, cosine schedule with 40 warmup steps, peak 0.00001, 400 steps | The first logged NaN was at step 90 for training and step 100 for validation. Every later validation reading through step 400 was NaN. The runner still saved an adapter. |
| Qwen3 8B | 4-bit base, LoRA on 8 layers, rank 8, scale 2, fixed learning rate 0.00001, 600 steps | Validation loss fell from 3.098 at step 1 to 2.575 at step 600. The lowest reading was 2.335 at step 200. My verdict after reading the replies was “wrong corpus register.” |

The 30B builder selected chat turns marked `human` and used the preceding assistant text as context when available. It also accepted passages from essays. Both 30B recipes masked the prompt during training. The 8B builder took user-role turns from ChatGPT exports and could also accept Chronicle entries that passed a first-person wording check. A role label tells me who sent a passage. They might have pasted it. Even when they wrote it, who they were talking to matters.

ForgeFrame could emit candidate training pairs from recorded experience. The voice trainer read from my writing pipeline. I never connected the two or promoted a trained voice adapter into everyday use.

The v1 figures come from a retrospective in the original runner. For v2 and 8B I've included numeric excerpts from the runs. The 8B comparison script samples up to 20 validation prompts and shuffles the base and tuned replies for each. The verdict above is my reading of those replies. The numeric series reports token loss. [30B v2 losses](30b/v2-loss.txt) · [8B validation](8b/val-curve.txt) · [30B blind comparison excerpt](30b/ab-generation.md) · [8B blind comparison](8b/eval_ab.py)

To follow one example into training, open either corpus builder and find the `assistant` field in the output pair. The shell scripts adapt the original MLX commands for manual use. They take a local base model, prepared train and validation splits, and a fresh output path on an Apple Silicon machine with MLX-LM installed. The 30B runner uses the v2 recipe. The 8B runner applies the reduced profile to its base YAML. [30B corpus](30b/build_voice_corpus.py) · [8B corpus](8b/prep.py) · [30B runner](30b/train.sh) · [8B runner](8b/train.sh) · [MLX to PEFT conversion](8b/mlx_adapter_to_peft.py)

The scripts and recipes are drawn from CREATURE at `cbe3687`. The 30B JSON files preserve the saved settings with portable paths. Reproducing the original runs would require the private corpora and model snapshots used at the time.
