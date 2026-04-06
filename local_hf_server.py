import os
import time
import torch
from flask import Flask, request, jsonify, send_file
from flask_cors import CORS
from transformers import AutoModelForCausalLM, AutoTokenizer
import asyncio
import tempfile
import edge_tts

app = Flask(__name__)
CORS(app)

MODEL_NAME = "Qwen/Qwen3.5-0.8B"
PORT = 11434


tokenizer = None
model = None

# We are bypassing the HuggingFace model loading completely to save RAM
# and allow the server to run purely as a fast TTS engine.
print("Running in TTS-only mode (No HF model loaded). Server ready!")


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
    # Because we disabled the model, we intentionally return an error here.
    # This automatically triggers your Next.js route.ts to flawlessly "fallback to local NLP response".
    return jsonify({"error": "Model disabled, falling back to NLP"}), 503


@app.route('/api/tts', methods=['POST'])
def tts():
    """
    Generate high-quality realistic TTS using Microsoft Edge's Neural voices.
    """
    data = request.json
    if not data or 'text' not in data:
        return jsonify({"error": "Missing 'text' in request"}), 400

    text = data['text']
    # Choose a realistic, warm voice. 'en-US-AvaNeural' is excellent for female voices.
    # 'en-US-BrianNeural' is a good male alternative.
    voice = data.get('voice', 'en-US-AvaNeural')

    async def _generate_audio():
        communicate = edge_tts.Communicate(text, voice)
        
        # We save this to a temp file, then return it via send_file
        temp_file = tempfile.NamedTemporaryFile(delete=False, suffix=".mp3")
        temp_file.close() # close so edge_tts can write to it safely
        
        await communicate.save(temp_file.name)
        return temp_file.name

    try:
        audio_path = asyncio.run(_generate_audio())
        return send_file(audio_path, mimetype='audio/mpeg')
    except Exception as e:
        print(f"Error during TTS generation: {e}")
        return jsonify({"error": str(e)}), 500


if __name__ == '__main__':
    print("==========================================")
    print(f" Local HF Server — OPTIMISED FOR GPU     ")
    print(f" Model  : {MODEL_NAME}                   ")
    print(f" Port   : http://localhost:{PORT}         ")
    print("==========================================")
    app.run(host='0.0.0.0', port=PORT, debug=False, threaded=True)
