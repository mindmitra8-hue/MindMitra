# Local Model Setup Guide

This project now runs **Qwen 3.5 0.8B** locally instead of using cloud APIs.

## Machine Requirements
- **RAM:** 16GB (minimum)
- **GPU:** NVIDIA GPU with CUDA support (Ryzen 7 CPU for CPU acceleration)
- **Storage:** 5GB free disk space
- **OS:** Windows 10/11 or Linux

## Prerequisites Installation

### Option 1: Windows (Run `setup_local_model.bat`)
The batch script will automatically:
- Download and install Ollama
- Pull the Qwen 3.5 0.8B model
- Set up environment variables
- Start the model server

```batch
setup_local_model.bat
```

### Option 2: Linux/macOS (Run `setup_local_model.sh`)
```bash
chmod +x setup_local_model.sh
./setup_local_model.sh
```

### Manual Setup

1. **Install Ollama** (handles CUDA/GPU automatically):
   - Download: https://ollama.ai
   - Install and validate: `ollama --version`

2. **Pull Qwen 3.5 0.8B Model**:
   ```bash
   ollama pull qwen2.5:0.5b
   ```

3. **Start Model Server**:
   ```bash
   ollama serve
   ```
   The server will run on `http://localhost:11434`

4. **Install Node Dependencies**:
   ```bash
   cd client
   npm install
   ```

## Environment Variables

Create `.env.local` in the `client/` directory:

```env
# Local model configuration
LOCAL_MODEL_SERVER=http://localhost:11434
LOCAL_MODEL_NAME=qwen2.5:0.5b

# Keep existing variables if needed
NEXT_PUBLIC_API_URL=http://localhost:3000
MONGODB_URI=mongodb://localhost:27017/mental-health
```

## Running the Application

### Terminal 1: Start Model Server
```bash
ollama serve
```
Wait for: `Listening on 127.0.0.1:11434`

### Terminal 2: Start Next.js Development Server
```bash
cd client
npm run dev
```
Access at `http://localhost:3000`

## Model Server Health Check

```bash
curl http://localhost:11434/api/tags
```

Should return available models with `qwen2.5:0.5b` listed.

## Testing Local Model

Visit `http://localhost:3000/express/chat` to test the chat interface using local model inference.

## Performance Tips

1. **GPU Utilization**: Ollama automatically detects and uses NVIDIA GPU
2. **Memory Optimization**: Qwen 0.5B uses ~2GB RAM, leaving room for Node.js and other processes
3. **Batch Processing**: The API automatically batches prompts for efficiency
4. **Caching**: Model is cached locally after first pull—subsequent runs start instantly

## Troubleshooting

### Model server not responding
```bash
# Check if Ollama is running
curl http://localhost:11434/api/tags

# Restart Ollama
ollama serve
```

### Out of memory errors
- Close unnecessary applications
- Ensure 16GB RAM is available
- Check GPU memory: `nvidia-smi`

### CUDA errors
- Update NVIDIA drivers: https://www.nvidia.com/Download/driverDetails.aspx
- Reinstall Ollama (will update CUDA libraries)

## Model Specifications

- **Model**: Qwen 3.5 0.8B
- **Context Window**: 32k tokens
- **Quantization**: 4-bit (optimized for 16GB systems)
- **Inference Speed**: ~50-100 tokens/sec (GPU), 10-20 tokens/sec (CPU)
- **Memory Usage**: ~2-3GB on GPU

## Migration Notes

All API endpoints (`/api/chat`, `/api/journal`, `/api/trends`) now call the local model server instead of Groq. No frontend changes needed.

---

For issues or questions, check `LOCAL_MODEL_SERVER_API.md` for detailed endpoint documentation.
