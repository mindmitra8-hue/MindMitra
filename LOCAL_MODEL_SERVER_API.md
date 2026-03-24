# Local Model Server API & Configuration

## Overview

This application now uses **Qwen 3.5 0.8B** served locally via Ollama instead of Groq's cloud API. All LLM interactions go through the local model server.

## Server Configuration

### Environment Variables

Set these in `client/.env.local`:

```env
# Required: Local model server endpoint (default: http://localhost:11434)
LOCAL_MODEL_SERVER=http://localhost:11434

# Required: Model name to use (see usage below)
LOCAL_MODEL_NAME=qwen2.5:0.5b

# Other app configs
NEXT_PUBLIC_API_URL=http://localhost:3000
MONGODB_URI=mongodb://localhost:27017/mental-health
```

## Server Endpoints

The local Ollama server exposes these endpoints:

### 1. Health Check
```bash
GET http://localhost:11434/api/tags
```
Returns list of available models.

### 2. Chat Completion
```bash
POST http://localhost:11434/api/chat
Content-Type: application/json

{
  "model": "qwen2.5:0.5b",
  "messages": [
    {
      "role": "system",
      "content": "You are a helpful assistant."
    },
    {
      "role": "user",
      "content": "Hello!"
    }
  ],
  "stream": false,
  "options": {
    "temperature": 0.7,
    "top_p": 0.9,
    "top_k": 40,
    "num_predict": 256,
    "repeat_penalty": 1.1
  }
}
```

**Response:**
```json
{
  "model": "qwen2.5:0.5b",
  "created_at": "2024-01-15T10:30:45Z",
  "message": {
    "role": "assistant",
    "content": "Hello! How can I help you?"
  },
  "done": true,
  "total_duration": 1234567890,
  "load_duration": 123456,
  "prompt_eval_count": 42,
  "prompt_eval_duration": 456789,
  "eval_count": 28,
  "eval_duration": 654321
}
```

## Client Library Usage

### LocalModelClient Class

In your application code, use the LocalModelClient:

```typescript
import { getLocalModelClient } from '@/lib/local-model';

const client = getLocalModelClient();

// 1. Chat Completion
const response = await client.createChatCompletion(
  [
    {
      role: 'system',
      content: 'You are a helpful assistant.',
    },
    {
      role: 'user',
      content: 'What is 2+2?',
    },
  ],
  {
    temperature: 0.7,
    top_p: 0.9,
    num_predict: 256,
  }
);

console.log(response.choices[0].message.content);
// Output: "2 + 2 equals 4."

// 2. JSON Completion (for structured outputs)
const jsonResponse = await client.createJsonCompletion(
  [
    {
      role: 'system',
      content: 'Extract key information as JSON.',
    },
    {
      role: 'user',
      content: 'John is happy and excited about the project.',
    },
  ],
  {
    temperature: 0.1,
    num_predict: 150,
  }
);

console.log(jsonResponse);
// Output: { emotion: 'happy', sentiment: 'positive' }

// 3. Health Check
const isHealthy = await client.healthCheck();
if (!isHealthy) {
  console.log('Model server is not responding!');
}

// 4. Get Model Info
const info = await client.getModelInfo();
console.log(`Model: ${info?.name}, Size: ${info?.size}`);
```

## Model Parameters

### Temperature
Controls randomness (0.0 - 2.0)
- **0.0-0.1**: Deterministic, good for JSON/analysis
- **0.5-0.7**: Balanced (default for chat)
- **1.5+**: Very random/creative

### Top-P
Cumulative probability for nucleus sampling (0.0 - 1.0)
- **0.9**: Default, allows diverse tokens

### Top-K
Keep top-K most likely tokens (typically 40)

### Num_Predict
Max tokens to generate (for this app: 150-256)

### Repeat Penalty
Penalize repeated tokens (typically 1.1)

## API Routes Using Local Model

### 1. POST /api/chat
Main chat endpoint using local model.

**Implementation**: [client/src/app/api/chat/route.ts](../client/src/app/api/chat/route.ts)

Uses `getLocalModelResponse()` which calls:
```typescript
const completion = await client.createChatCompletion(messages, {
  temperature: 0.72,
  top_p: 0.9,
  num_predict: 280,
});
```

### 2. Memory Update (Background)
During chat, memory is updated with JSON extraction from conversation.

**Implementation**: [client/src/lib/memory.ts](../client/src/lib/memory.ts)

Uses `createJsonCompletion()`:
```typescript
const parsed = await groqClient.createJsonCompletion(
  [
    {
      role: 'system',
      content: 'Extract summary and facts as JSON...',
    },
    { role: 'user', content: conversationExcerpt },
  ],
  { temperature: 0.1, num_predict: 250 }
);
```

### 3. Journal Analysis
When user submits a journal entry, it's analyzed for facts, triggers, coping strategies.

**Implementation**: [client/src/lib/journal-analysis.ts](../client/src/lib/journal-analysis.ts)

Uses `createJsonCompletion()`:
```typescript
const parsed = await modelClient.createJsonCompletion(
  [
    {
      role: 'system',
      content: 'Extract facts, triggers, coping, tags as JSON...',
    },
    { role: 'user', content: journalEntry },
  ],
  { temperature: 0.15, num_predict: 150 }
);
```

## Performance Characteristics

### Qwen 3.5 0.8B Model (4-bit quantized)

| Metric | Value |
|--------|-------|
| **Model Size** | ~800MB on disk |
| **RAM Usage** | ~2-3GB (with quantization) |
| **GPU Memory** | ~1.5-2GB (NVIDIA) |
| **Speed (GPU)** | ~50-100 tokens/sec |
| **Speed (CPU)** | ~10-20 tokens/sec |
| **Context Window** | 32k tokens |
| **Quantization** | 4-bit (INT4) |

### Inference Costs
- **Chat completion**: ~1.5-3 seconds
- **JSON extraction**: ~2-4 seconds
- **Memory summary**: ~2-3 seconds

All completely free after initial model download (5GB bandwidth one-time).

## Troubleshooting

### Model Server Not Responding

```bash
# Check if Ollama is running
curl http://localhost:11434/api/tags

# If not running, start it
ollama serve

# If model not found, pull it
ollama pull qwen2.5:0.5b
```

### Out of Memory

Check available system memory:
```bash
# Windows
wmic OS get TotalVisibleMemorySize /format:list
wmic OS get FreePhysicalMemory /format:list

# Linux/macOS
free -h
# or
top -l 1 | grep PhysMem
```

Ensure 16GB available with Qwen 0.8B.

### Slow Inference

Check GPU is being used:
```bash
# NVIDIA GPU
nvidia-smi

# Should show GPU memory usage increasing during inference
```

If CPU-only, inference will be 5-10x slower. Ensure CUDA drivers are installed.

### Timeout Errors

The client has a 120-second timeout. If responses take longer:
1. Check system load: `top` / Task Manager
2. Free up RAM
3. Consider using smaller context window

## Migration from Groq

All Groq API calls have been replaced:

| Component | Old | New |
|-----------|-----|-----|
| Chat API | `new Groq({ apiKey })` | `getLocalModelClient()` |
| Method | `.chat.completions.create()` | `.createChatCompletion()` |
| JSON Mode | `response_format: { type: 'json_object' }` | `.createJsonCompletion()` |
| Model | `llama-3.1-8b-instant` | `qwen2.5:0.5b` |

No frontend or database changes needed—everything is a drop-in replacement.

## Advanced: Custom Model

To use a different model:

1. **Pull the model**:
   ```bash
   ollama pull mistral:7b
   ```

2. **Update environment**:
   ```env
   LOCAL_MODEL_NAME=mistral:7b
   ```

3. **Adjust parameters** (optional):
   - Larger models may need higher `num_predict` and `num_ctx`
   - Temperature tuning based on model characteristics

## References

- [Ollama Documentation](https://ollama.ai)
- [Qwen Model Card](https://huggingface.co/Qwen/Qwen2.5-0.5B)
- [LocalModelClient Source](../client/src/lib/local-model.ts)
