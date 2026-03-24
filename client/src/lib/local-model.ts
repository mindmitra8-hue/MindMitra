/**
 * Local Model Client
 * Interfaces with Qwen 3.5 0.8B running via Ollama
 * Replaces Groq API calls for chat, memory, and analysis
 */

interface LocalModelResponse {
    model: string;
    created_at: string;
    message: {
        role: string;
        content: string;
    };
    done: boolean;
    total_duration?: number;
    load_duration?: number;
    prompt_eval_count?: number;
    prompt_eval_duration?: number;
    eval_count?: number;
    eval_duration?: number;
}

interface LocalModelOptions {
    temperature?: number;
    top_p?: number;
    top_k?: number;
    num_predict?: number;
    repeat_penalty?: number;
}

interface LocalModelMessage {
    role: 'system' | 'user' | 'assistant';
    content: string;
}

export class LocalModelClient {
    private serverUrl: string;
    private modelName: string;

    constructor() {
        this.serverUrl = process.env.LOCAL_MODEL_SERVER || 'http://localhost:11434';
        this.modelName = process.env.LOCAL_MODEL_NAME || 'Qwen/Qwen3.5-0.8B';
        
        // Log initialization for debugging
        if (process.env.NODE_ENV === 'development') {
            console.log('[LocalModelClient] Initialized with:', {
                server: this.serverUrl,
                model: this.modelName,
            });
        }
    }

    /**
     * Check if model server is available
     */
    async healthCheck(): Promise<boolean> {
        try {
            const response = await fetch(`${this.serverUrl}/api/tags`, {
                timeout: 5000,
            });
            return response.ok;
        } catch (error) {
            console.error('[LocalModelClient] Health check failed:', error);
            return false;
        }
    }

    /**
     * Call the local model for chat completion
     * Compatible with Groq API format for easy migration
     */
    async createChatCompletion(
        messages: LocalModelMessage[],
        options?: LocalModelOptions & { response_format?: { type: string } }
    ): Promise<{ choices: Array<{ message: { content: string } }> }> {
        try {
            const isHealthy = await this.healthCheck();
            if (!isHealthy) {
                throw new Error(
                    `Model server not responding at ${this.serverUrl}. ` +
                    'Make sure Ollama is running: "ollama serve"'
                );
            }

            const payload = {
                model: this.modelName,
                messages: messages,
                stream: false,
                options: {
                    temperature: options?.temperature ?? 0.7,
                    top_p: options?.top_p ?? 0.9,
                    top_k: options?.top_k ?? 40,
                    repeat_penalty: options?.repeat_penalty ?? 1.1,
                    num_predict: options?.num_predict ?? 256,
                },
            };

            const response = await fetch(`${this.serverUrl}/api/chat`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(payload),
                timeout: 120000, // 2 minute timeout for longer responses
            });

            if (!response.ok) {
                const error = await response.text();
                throw new Error(`Model API error: ${response.status} - ${error}`);
            }

            const data = (await response.json()) as LocalModelResponse;

            // Convert Ollama response to Groq-compatible format
            return {
                choices: [
                    {
                        message: {
                            content: data.message.content,
                        },
                    },
                ],
            };
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : String(error);
            console.error('[LocalModelClient] Chat completion failed:', errorMessage);
            throw error;
        }
    }

    /**
     * Specialized method for JSON responses (for memory/analysis)
     * Enforces JSON response format
     */
    async createJsonCompletion(
        messages: LocalModelMessage[],
        options?: LocalModelOptions
    ): Promise<Record<string, unknown>> {
        try {
            // Add JSON format instruction to system prompt
            const enhancedMessages = messages.map((msg, idx) => {
                if (idx === 0 && msg.role === 'system') {
                    return {
                        ...msg,
                        content:
                            msg.content +
                            '\n\nYou MUST respond with valid JSON only, no other text.',
                    };
                }
                return msg;
            });

            const response = await this.createChatCompletion(enhancedMessages, {
                ...options,
                temperature: options?.temperature ?? 0.1, // Lower temp for JSON
            });

            const content = response.choices[0].message.content;

            // Try to extract JSON from response
            try {
                return JSON.parse(content);
            } catch {
                // If parsing fails, try to extract JSON from markdown code blocks
                const jsonMatch = content.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
                if (jsonMatch) {
                    return JSON.parse(jsonMatch[1]);
                }
                throw new Error('Failed to parse JSON response from model');
            }
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : String(error);
            console.error('[LocalModelClient] JSON completion failed:', errorMessage);
            throw error;
        }
    }

    /**
     * Get model information
     */
    async getModelInfo(): Promise<{ name: string; size: string } | null> {
        try {
            const response = await fetch(`${this.serverUrl}/api/tags`);
            if (!response.ok) return null;

            interface ModelData {
                models: Array<{
                    name: string;
                    size: number;
                    digest: string;
                    modified_at: string;
                }>;
            }
            const data = (await response.json()) as ModelData;
            const model = data.models.find((m) => m.name === this.modelName);

            if (model) {
                return {
                    name: model.name,
                    size: `${(model.size / 1024 / 1024 / 1024).toFixed(2)} GB`,
                };
            }
            return null;
        } catch (error) {
            console.error('[LocalModelClient] Failed to get model info:', error);
            return null;
        }
    }
}

/**
 * Singleton instance for use across the application
 */
let instance: LocalModelClient | null = null;

export function getLocalModelClient(): LocalModelClient {
    if (!instance) {
        instance = new LocalModelClient();
    }
    return instance;
}
