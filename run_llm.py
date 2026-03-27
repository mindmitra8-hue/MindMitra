from transformers import AutoModelForCausalLM, AutoTokenizer
import torch

model_name = "Qwen/Qwen3.5-0.8B"

print(f"Loading tokenizer {model_name}...")
tokenizer = AutoTokenizer.from_pretrained(model_name)

print(f"Loading model {model_name}...")
model = AutoModelForCausalLM.from_pretrained(
    model_name,
    device_map="auto",              # automatic CPU-GPU split
    torch_dtype=torch.bfloat16,     # use bfloat16 for RTX GPUs
    offload_folder="offload",       # CPU offload directory
    offload_state_dict=True         # safer loading
)

prompt = "Explain CPU offloading simply."

inputs = tokenizer(prompt, return_tensors="pt")
inputs = {k: v.to(model.device) for k, v in inputs.items()}

print("Generating response...")
output = model.generate(
    **inputs,
    max_new_tokens=100,
    temperature=0.7
)

print("\n--- Output ---\n")
print(tokenizer.decode(output[0], skip_special_tokens=True))
print("\n--------------\n")
