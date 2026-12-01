#!/bin/bash
# Manual version of the MLX full-run command. The 8B full run used the reduced memory profile, with 8 layers.
set -euo pipefail
if [ "$#" -ne 3 ]; then
  echo "usage: bash train.sh LOCAL_MODEL_DIR PREPARED_DATA_DIR NEW_ADAPTER_DIR" >&2
  exit 2
fi
model=$1
data=$2
output=$3
if [ ! -f "$model/config.json" ] || [ ! -s "$data/train.jsonl" ] || [ ! -s "$data/valid.jsonl" ]; then
  echo "Supply a local model and a prepared dataset with train and validation splits." >&2
  exit 2
fi
model=$(cd "$model" && pwd -P)
data=$(cd "$data" && pwd -P)
config_dir=$(cd "$(dirname "$0")" && pwd -P)
# Reserve a fresh output directory before handing it to MLX.
mkdir -- "$output"
exec python3 -m mlx_lm lora --train -c "$config_dir/lora-config.yaml" \
  --model "$model" --data "$data" --adapter-path "$output" --batch-size 1 --num-layers 8 --grad-checkpoint
