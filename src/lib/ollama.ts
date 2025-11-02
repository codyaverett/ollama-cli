import type {
  OllamaChatRequest,
  OllamaChatResponse,
  OllamaMessage,
  OllamaModel,
  OllamaTool,
} from "../types.ts";

export class OllamaClient {
  constructor(private baseUrl: string) {}

  async listModels(): Promise<OllamaModel[]> {
    try {
      const response = await fetch(`${this.baseUrl}/api/tags`);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      const data = await response.json();
      return data.models || [];
    } catch (error) {
      throw new Error(`Failed to list models: ${error.message}`);
    }
  }

  async chat(
    model: string,
    messages: OllamaMessage[],
    tools?: OllamaTool[],
  ): Promise<OllamaMessage> {
    const request: OllamaChatRequest = {
      model,
      messages,
      stream: false,
    };

    if (tools && tools.length > 0) {
      request.tools = tools;
    }

    try {
      const response = await fetch(`${this.baseUrl}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(request),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data: OllamaChatResponse = await response.json();
      return data.message;
    } catch (error) {
      throw new Error(`Chat request failed: ${error.message}`);
    }
  }

  async *chatStream(
    model: string,
    messages: OllamaMessage[],
    tools?: OllamaTool[],
  ): AsyncGenerator<string | OllamaMessage, void, unknown> {
    const request: OllamaChatRequest = {
      model,
      messages,
      stream: true,
    };

    if (tools && tools.length > 0) {
      request.tools = tools;
    }

    try {
      const response = await fetch(`${this.baseUrl}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(request),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      if (!response.body) {
        throw new Error("Response body is null");
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let finalMessage: OllamaMessage | null = null;
      let accumulatedToolCalls: any[] = [];

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          if (line.trim()) {
            try {
              const data: OllamaChatResponse = JSON.parse(line);

              if (data.message.content) {
                yield data.message.content;
              }

              // Accumulate tool_calls from any chunk
              if (data.message.tool_calls && data.message.tool_calls.length > 0) {
                accumulatedToolCalls = data.message.tool_calls;
              }

              if (data.done) {
                finalMessage = data.message;
                // Add accumulated tool_calls to final message if present
                if (accumulatedToolCalls.length > 0) {
                  finalMessage.tool_calls = accumulatedToolCalls;
                }
              }
            } catch (e) {
              console.error("Failed to parse streaming response:", e);
            }
          }
        }
      }

      // Yield the final message so it can be captured
      if (finalMessage) {
        yield finalMessage;
      }
    } catch (error) {
      throw new Error(`Streaming chat failed: ${error.message}`);
    }
  }

  async checkHealth(): Promise<boolean> {
    try {
      const response = await fetch(`${this.baseUrl}/api/tags`, {
        method: "GET",
      });
      return response.ok;
    } catch {
      return false;
    }
  }

  async pullModel(name: string, onProgress?: (progress: string) => void): Promise<void> {
    try {
      const response = await fetch(`${this.baseUrl}/api/pull`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, stream: true }),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      if (!response.body) {
        throw new Error("Response body is null");
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          if (line.trim()) {
            try {
              const data = JSON.parse(line);
              if (onProgress && data.status) {
                onProgress(data.status);
              }
            } catch {
              // Ignore parsing errors
            }
          }
        }
      }
    } catch (error) {
      throw new Error(`Failed to pull model: ${error.message}`);
    }
  }
}
