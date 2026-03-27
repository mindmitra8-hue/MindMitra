import os
import time
import torch
from flask import Flask, request, jsonify
from flask_cors import CORS
from transformers import AutoModelForCausalLM, AutoTokenizer

app = Flask(__name__)
CORS(app)

MODEL_NAME = "Qwen/Qwen3.5-0.8B"
PORT = 11434

# ── GPU Optimizations ────────────────────────────────────────────────────────
print(f"Loading {MODEL_NAME} on GPU ...")

tokenizer = AutoTokenizer.from_pretrained(MODEL_NAME, trust_remote_code=True)
model = AutoModelForCausalLM.from_pretrained(
    MODEL_NAME,
    device_map="auto",           
    torch_dtype=torch.bfloat16,  # bfloat16 for RTX
    trust_remote_code=True,
    low_cpu_mem_usage=True,      # Reduce peak RAM during loading
)
model.eval()  # Lock into inference mode

# ── Warmup pass (so first real request isn't slow) ───────────────────────────
print("Warming up model...")
with torch.inference_mode():
    warmup_input = tokenizer("Hello", return_tensors="pt")
    warmup_input = {k: v.to(model.device) for k, v in warmup_input.items()}
    model.generate(**warmup_input, max_new_tokens=5, do_sample=False)
print("Warmup done. Server ready!")


@app.route('/api/tags', methods=['GET'])
def get_tags():
    return jsonify({
        "models": [{
            "name": MODEL_NAME,
            "model": MODEL_NAME,
            "modified_at": "2024-01-01T00:00:00Z",
            "size": 1500000000,
            "digest": "default",
            "details": {
                "parent_model": "",
                "format": "safetensors",
                "family": "qwen",
                "families": ["qwen"],
                "parameter_size": "0.8B",
                "quantization_level": "None"
            }
        }]
    })


@app.route('/api/chat', methods=['POST'])
def chat():
    data = request.json
    if not data or 'messages' not in data:
        return jsonify({"error": "Invalid request, missing messages array"}), 400

    messages = data['messages']
    options  = data.get('options', {})

    # Cap tokens — allow richer, empathetic multi-part responses
    max_new_tokens = min(int(options.get('num_predict', 280)), 350)
    temperature    = float(options.get('temperature', 0.72))
    top_p          = float(options.get('top_p', 0.92))

    # Format prompt using model's chat template
    try:
        prompt = tokenizer.apply_chat_template(
            messages,
            tokenize=False,
            add_generation_prompt=True
        )
    except Exception:
        prompt = "\n".join([f"{m['role']}: {m['content']}" for m in messages]) + "\nassistant:\n"

    inputs = tokenizer(prompt, return_tensors="pt", add_special_tokens=False)
    inputs = {k: v.to(model.device) for k, v in inputs.items()}
    input_length = inputs["input_ids"].shape[1]

    try:
        start = time.time()
        with torch.inference_mode():          # Faster than no_grad
            outputs = model.generate(
                **inputs,
                max_new_tokens=max_new_tokens,
                do_sample=True,               # Sampling — natural, varied, empathetic
                temperature=temperature,
                top_p=top_p,
                pad_token_id=tokenizer.eos_token_id,
                eos_token_id=tokenizer.eos_token_id,
                use_cache=True,               # KV cache enabled
                no_repeat_ngram_size=4,       # Prevents word-loop repetition
            )
        elapsed = round(time.time() - start, 2)

        generated = outputs[0][input_length:]
        response_text = tokenizer.decode(generated, skip_special_tokens=True).strip()

        print(f"[chat] Generated {len(generated)} tokens in {elapsed}s")

        return jsonify({
            "model": MODEL_NAME,
            "created_at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
            "message": {
                "role": "assistant",
                "content": response_text
            },
            "done": True,
            "eval_duration_seconds": elapsed
        })

    except Exception as e:
        print(f"Error during generation: {e}")
        return jsonify({"error": str(e)}), 500


if __name__ == '__main__':
    print("==========================================")
    print(f" Local HF Server — OPTIMISED FOR GPU     ")
    print(f" Model  : {MODEL_NAME}                   ")
    print(f" Port   : http://localhost:{PORT}         ")
    print("==========================================")
    app.run(host='0.0.0.0', port=PORT, debug=False, threaded=True)
