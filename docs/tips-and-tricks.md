# Tips & Tricks

Advanced usage patterns, optimizations, and uncommon use cases for Ollama CLI.

## Model Context Windows

Understanding your model's context length is crucial for long conversations:

### Check Model Context Length

```bash
ollama show llama3.2:3b
```

This displays model information including the context window size.

### Common Model Context Lengths

| Model | Context Length | Notes |
|-------|---------------|-------|
| llama3.2:3b | 128K tokens | Great balance of speed and capability |
| llama3.1:8b | 128K tokens | Better tool calling, needs more VRAM |
| qwen2.5:1.5b | 32K tokens | Fast but poor tool calling |
| codellama | 16K-100K | Varies by variant |

### Managing Long Conversations

**Resume conversations to preserve context:**
```bash
# Start chat and note the conversation ID
deno task dev chat

# Later, resume with full context
deno task dev chat -r <conversation-id>
```

**Export conversations for analysis:**
```bash
# In chat, type:
/export
# Creates: conversation-<id>.md
```

**Clear context when starting fresh:**
```bash
# In chat, type:
/clear
# Clears message history while keeping connection
```

## Performance Optimization

### Choose the Right Model Size

**For faster responses (limited VRAM):**
- Use `llama3.2:3b` - Good balance of speed and capability
- Context: 128K tokens
- VRAM: ~2GB

**For better tool calling:**
- Use `llama3.1:8b` or larger
- Better at complex multi-step operations
- VRAM: ~5-8GB

### Check Available VRAM

```bash
# macOS
system_profiler SPDisplaysDataType | grep VRAM

# Linux with nvidia-smi
nvidia-smi

# Check what Ollama is using
ollama ps
```

### Pull Quantized Models

Quantized models use less memory:

```bash
# Full precision (largest, best quality)
ollama pull llama3.2:3b

# Quantized versions (smaller, faster)
ollama pull llama3.2:3b-q4_0    # 4-bit quantization
ollama pull llama3.2:3b-q5_0    # 5-bit quantization
```

## Advanced Tool Calling

### System Message Guidance

The CLI automatically adds a system message to guide tool usage. For browsers:
- Always navigates before taking screenshots
- Calls tools sequentially
- Waits for results before next action

### Custom Tool Workflows

**Sequential browser operations:**
```
You: Navigate to github.com, take a screenshot, then click the login button
```

The model will:
1. Call `browser_navigate` with github.com
2. Call `browser_take_screenshot`
3. Call `browser_click` on login button

**Inspection workflows:**
```
You: Check the console logs and network requests on example.com
```

The model will:
1. Navigate to the site
2. Call `browser_console_messages`
3. Call `browser_network_requests`

### Model Limitations with Tools

Small models (< 7B parameters) may:
- Forget to call required prerequisites (e.g., navigate before screenshot)
- Call wrong tools
- Provide incomplete arguments

**Workarounds:**
1. Be more explicit in prompts: "First navigate to X, then take screenshot"
2. Use larger models when available
3. Chain operations in separate messages

## Conversation Management

### List All Conversations

```bash
# View saved conversations
ls -la ~/.ollama-cli/history/
```

Each conversation is saved as JSON with full message history.

### Export Multiple Conversations

```bash
# In chat session
/export  # Creates markdown file

# Or manually from history folder
cat ~/.ollama-cli/history/<conversation-id>.json | jq
```

### Conversation Titles

Conversations are auto-titled based on the first message. To find specific ones:

```bash
# Search conversation files
grep -r "your search term" ~/.ollama-cli/history/
```

## MCP Server Configuration

### Environment Variables in MCP Config

Pass environment variables to MCP servers:

```json
{
  "playwright": {
    "command": "npx",
    "args": ["-y", "@automatalabs/mcp-server-playwright"],
    "env": {
      "BROWSER": "chromium",
      "HEADLESS": "false",
      "DOWNLOADS_DIR": "/Users/you/Downloads/screenshots"
    }
  }
}
```

### Multiple MCP Servers

Run multiple tool servers simultaneously:

```json
{
  "playwright": {
    "command": "npx",
    "args": ["-y", "@automatalabs/mcp-server-playwright"]
  },
  "filesystem": {
    "command": "npx",
    "args": ["-y", "@modelcontextprotocol/server-filesystem"]
  },
  "github": {
    "command": "npx",
    "args": ["-y", "@modelcontextprotocol/server-github"],
    "env": {
      "GITHUB_TOKEN": "your-token-here"
    }
  }
}
```

All tools from all servers are available simultaneously.

### Disable Servers Temporarily

```json
{
  "playwright": {
    "command": "npx",
    "args": ["-y", "@automatalabs/mcp-server-playwright"],
    "disabled": true
  }
}
```

Server won't connect but config is preserved.

## Streaming Response Handling

### Understanding Streaming

The CLI streams tokens as they're generated:
- Faster perceived response time
- See responses forming in real-time
- Tool calls appear after text generation completes

### Tool Calls in Streams

When a model decides to call a tool:
1. Text response streams normally
2. `tool_calls` arrive in final chunk
3. CLI executes tools automatically
4. Results sent back to model
5. Model generates final response with tool results

## Debugging

### Enable Verbose Logging

For development, add debug logging:

```typescript
// In src/lib/ollama.ts
console.log("[DEBUG] Streaming chunk:", data);

// In src/lib/mcp_manager.ts
console.log("[DEBUG] Tool execution:", { toolName, args });
```

### Check Ollama Logs

```bash
# View Ollama service logs (macOS)
tail -f ~/.ollama/logs/server.log

# View Ollama service logs (Linux)
journalctl -u ollama -f
```

### MCP Connection Issues

```bash
# Test MCP server manually
npx -y @automatalabs/mcp-server-playwright

# Check if server provides tools
# Should see JSON-RPC initialization
```

## Keyboard Shortcuts

In chat:
- `Ctrl+C` - Exit chat (saves conversation)
- `/help` - Show available commands
- `/exit` - Explicit exit
- `/clear` - Clear conversation history
- `/tools` - List available MCP tools

## Uncommon Use Cases

### Batch Processing with Chat

```bash
# Use heredoc for multi-line input
deno task dev chat << EOF
Navigate to example.com
Take a screenshot
Click the "About" link
Take another screenshot
/export
/exit
EOF
```

### Custom Model Parameters

Edit `src/lib/ollama.ts` to add custom parameters:

```typescript
const request: OllamaChatRequest = {
  model,
  messages,
  tools,
  stream: true,
  options: {
    temperature: 0.7,
    top_p: 0.9,
    num_ctx: 8192,  // Override context length
  }
};
```

### Headless Browser Automation

Configure Playwright MCP for headless mode:

```json
{
  "playwright": {
    "command": "npx",
    "args": ["-y", "@automatalabs/mcp-server-playwright"],
    "env": {
      "HEADLESS": "true"
    }
  }
}
```

### Automated Testing Workflows

Use the CLI for automated web testing:

```
You: Go to myapp.com/login, fill username with "test@example.com"
and password with "test123", click login, then verify we see "Dashboard"
```

Model will orchestrate the full workflow using MCP tools.

## Power User Tips

### Alias for Quick Access

```bash
# Add to ~/.zshrc or ~/.bashrc
alias oc="deno task --cwd ~/Projects/ollama-cli dev"

# Usage
oc chat
oc models
oc mcp
```

### Model-Specific Shortcuts

```bash
# Create shell functions for different models
function oc-small() {
  deno task --cwd ~/Projects/ollama-cli dev chat -m llama3.2:3b
}

function oc-large() {
  deno task --cwd ~/Projects/ollama-cli dev chat -m llama3.1:8b
}
```

### Pre-configured System Messages

Edit the system message in `src/commands/chat.ts` to customize behavior:

```typescript
const systemMessage: OllamaMessage = {
  role: "system",
  content: `You are an expert web automation assistant.

Your specialties:
- Web scraping and data extraction
- Automated testing
- Browser automation

Always explain what you're about to do before calling tools.`,
};
```

## Performance Monitoring

### Token Usage Tracking

Monitor context usage in long sessions:

```typescript
// Add to conversation display
console.log(`Messages: ${conversation.messages.length}`);
console.log(`Estimated tokens: ~${JSON.stringify(conversation).length / 4}`);
```

### Response Time Optimization

- Use smaller models for simple queries
- Use larger models only for complex tool orchestration
- Clear context when starting unrelated tasks
- Disable unused MCP servers

## Next Steps

- [Troubleshooting Guide](./troubleshooting.md) - Fix common issues
- [MCP Integration Guide](./mcp-integration.md) - Add more MCP servers
- [Model Selection Guide](./model-selection.md) - Choose the best model
