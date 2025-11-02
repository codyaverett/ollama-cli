# Troubleshooting Guide

Common issues and their solutions when using Ollama CLI.

## Connection Issues

### Cannot Connect to Ollama

**Error:**
```
❌ Cannot connect to Ollama. Is it running?
Expected URL: http://localhost:11434
```

**Solutions:**

1. **Check if Ollama is running:**
   ```bash
   ollama list
   ```
   If this fails, Ollama isn't running.

2. **Start Ollama:**
   ```bash
   # macOS/Linux
   ollama serve

   # Or use system service
   systemctl start ollama  # Linux
   ```

3. **Check Ollama URL:**
   ```bash
   # View current config
   deno task dev config

   # If using non-default URL, update config:
   # Edit ~/.ollama-cli/config.json
   {
     "ollamaBaseUrl": "http://localhost:11434"
   }
   ```

### MCP Server Connection Failed

**Error:**
```
⚠️  Failed to connect to 'playwright': ...
```

**Solutions:**

1. **Verify MCP server is installed:**
   ```bash
   npx -y @automatalabs/mcp-server-playwright
   ```
   Should see initialization messages.

2. **Check Node.js/npx is available:**
   ```bash
   node --version
   npm --version
   ```

3. **Fix command path in config:**
   ```json
   {
     "playwright": {
       "command": "npx",  // or full path: "/usr/local/bin/npx"
       "args": ["-y", "@automatalabs/mcp-server-playwright"]
     }
   }
   ```

4. **Check permissions:**
   ```bash
   # Ensure MCP config is readable
   ls -la ~/.ollama-cli/config.json
   chmod 644 ~/.ollama-cli/config.json
   ```

5. **Test with disabled servers:**
   Temporarily disable problematic servers:
   ```json
   {
     "playwright": {
       "command": "npx",
       "args": ["-y", "@automatalabs/mcp-server-playwright"],
       "disabled": true
     }
   }
   ```

## Model Issues

### No Models Available

**Error:**
```
❌ No models available. Pull a model first
```

**Solution:**
```bash
# List available models from Ollama library
ollama list

# Pull a model
ollama pull llama3.2:3b

# Verify it's available
ollama list
```

### Model Running Slow

**Symptoms:**
- Long delays between responses
- System freezing
- High memory usage

**Solutions:**

1. **Use smaller model:**
   ```bash
   ollama pull llama3.2:3b  # Instead of 8b or larger
   deno task dev chat -m llama3.2:3b
   ```

2. **Check available memory:**
   ```bash
   # macOS
   vm_stat

   # Linux
   free -h
   ```

3. **Use quantized model:**
   ```bash
   # Lower precision = faster, less memory
   ollama pull llama3.2:3b-q4_0
   ```

4. **Close other applications:**
   Free up VRAM/RAM by closing unnecessary apps.

### VRAM Allocation Error

**Error:**
```
failed to allocate buffer, size = 8484.02 MiB
```

**Solutions:**

1. **Use smaller model:**
   - llama3.2:3b (~2GB) instead of llama3.1:8b (~5GB)
   - qwen2.5:1.5b (~1GB) for very limited VRAM

2. **Check GPU memory:**
   ```bash
   # macOS
   system_profiler SPDisplaysDataType | grep VRAM

   # Linux (NVIDIA)
   nvidia-smi
   ```

3. **Use CPU instead of GPU:**
   ```bash
   # Set Ollama to use CPU
   export OLLAMA_NUM_GPU=0
   ollama serve
   ```

4. **Close other GPU-intensive applications**

## Tool Calling Issues

### Tools Not Being Called

**Symptoms:**
- Model responds with text but doesn't use tools
- Playwright doesn't open
- "I don't have access to that tool" responses

**Solutions:**

1. **Verify MCP servers are connected:**
   ```bash
   deno task dev chat
   # Look for: "Connected to MCP server 'playwright' with X tools"

   # In chat, check available tools:
   /tools
   ```

2. **Use model that supports tool calling:**
   - ✅ llama3.2:3b or larger
   - ✅ llama3.1:8b
   - ❌ qwen2.5:1.5b (too small)

3. **Be explicit in prompts:**
   ```
   Bad:  "show me google"
   Good: "navigate to google.com and take a screenshot"
   ```

4. **Check system message is active:**
   Verify in `src/commands/chat.ts:84-103` that system message is added.

5. **Restart chat for new conversations:**
   System message only applies to new conversations, not resumed ones.

### Tool Execution Fails

**Error:**
```
❌ Tool error: [error message]
```

**Solutions:**

1. **Check tool arguments:**
   ```
   # Bad: incomplete URL
   "navigate to google"

   # Good: complete URL
   "navigate to https://google.com"
   ```

2. **Browser not installed:**
   ```bash
   # Install Playwright browsers
   npx playwright install chromium
   ```

3. **Check tool output:**
   Look for error details in the tool result message.

### Browser Doesn't Navigate Before Screenshot

**Symptom:**
Model takes screenshot without navigating first.

**Solutions:**

1. **Use larger model:**
   Smaller models (<3B) may not understand tool prerequisites.

2. **Be more explicit:**
   ```
   Instead of: "screenshot of google.com"
   Use: "navigate to google.com, then take a screenshot"
   ```

3. **Break into steps:**
   ```
   You: Navigate to google.com
   [wait for response]
   You: Now take a screenshot
   ```

## Conversation Issues

### Cannot Resume Conversation

**Error:**
```
❌ Conversation 'xxx' not found
```

**Solutions:**

1. **List available conversations:**
   ```bash
   ls -la ~/.ollama-cli/history/
   ```

2. **Check conversation ID:**
   The ID is shown when starting a chat:
   ```
   Conversation: 0a545e0a-42c6-4b52-bc1b-a332348d28a0
   ```

3. **Verify history path:**
   ```bash
   deno task dev config
   # Check historyPath setting
   ```

### Conversation Export Fails

**Error:**
Problems exporting to markdown.

**Solutions:**

1. **Check write permissions:**
   ```bash
   pwd  # Check current directory
   touch test.md  # Test write permission
   rm test.md
   ```

2. **Use absolute path:**
   Conversation exports to current directory by default.

## Performance Issues

### Slow Startup

**Symptom:**
CLI takes long to start.

**Causes:**
- Ollama health check timeout
- MCP server startup delays

**Solutions:**

1. **Ensure Ollama is already running:**
   ```bash
   ollama serve &
   ```

2. **Disable slow MCP servers temporarily:**
   Add `"disabled": true` to server config.

### High Memory Usage

**Solutions:**

1. **Clear conversation history:**
   ```bash
   # In chat
   /clear
   ```

2. **Use smaller model:**
   ```bash
   deno task dev chat -m llama3.2:3b
   ```

3. **Limit context:**
   Edit request in `src/lib/ollama.ts` to add:
   ```typescript
   options: {
     num_ctx: 4096  // Smaller context window
   }
   ```

## Deno Issues

### Import Errors

**Error:**
```
error: Module not found
```

**Solution:**
```bash
# Clear Deno cache
rm -rf ~/.cache/deno

# Re-run
deno task dev chat
```

### Permission Errors

**Error:**
```
Requires net access to "localhost:11434"
```

**Solution:**

1. **Use dev task (has all permissions):**
   ```bash
   deno task dev chat
   ```

2. **Or add explicit permissions:**
   ```bash
   deno run --allow-net --allow-read --allow-write \
            --allow-env --allow-run src/main.ts chat
   ```

## Debug Mode

### Enable Debug Logging

For development/debugging, add logging back:

```typescript
// src/lib/ollama.ts - Add after line 113
console.log("[DEBUG] Tool calls:", data.message.tool_calls);

// src/lib/tools.ts - Add after line 37
console.log("[DEBUG] Executing tool:", toolCall.function.name);
console.log("[DEBUG] Arguments:", args);

// src/lib/mcp_manager.ts - Add after line 95
console.log("[DEBUG] Looking for tool:", toolName);
console.log("[DEBUG] Available tools:",
  Array.from(this.servers.values()).flatMap(s => s.tools.map(t => t.name)));
```

### Check Ollama Logs

```bash
# macOS
tail -f ~/.ollama/logs/server.log

# Linux
journalctl -u ollama -f

# Look for:
# - Model loading messages
# - Token generation stats
# - Error messages
```

## Getting Help

### Collect Debug Information

When reporting issues, include:

1. **System info:**
   ```bash
   uname -a
   deno --version
   ollama --version
   ```

2. **Model info:**
   ```bash
   ollama list
   ollama show llama3.2:3b
   ```

3. **Config:**
   ```bash
   cat ~/.ollama-cli/config.json
   ```

4. **Error messages:**
   Copy full error output from terminal.

5. **Steps to reproduce:**
   Exact commands and inputs that cause the issue.

### Common Solutions Checklist

- [ ] Ollama is running (`ollama list` works)
- [ ] Model is pulled (`ollama list` shows it)
- [ ] MCP servers are configured correctly
- [ ] Using model ≥3B for tool calling
- [ ] Sufficient VRAM/RAM available
- [ ] Deno permissions are granted
- [ ] Node.js/npx available for MCP servers

## Known Limitations

### Model Limitations

- **Small models (<3B):** Poor tool calling reliability
- **Quantized models:** May have degraded tool calling
- **Context limits:** Very long conversations may exceed context

### MCP Limitations

- **Stdio transport only:** Currently only supports stdio MCP servers
- **No streaming tools:** Tools execute completely before results return
- **Sequential execution:** Tools run one at a time, not in parallel

### Browser Automation

- **Headless mode:** Some sites detect and block headless browsers
- **Authentication:** Complex auth flows may not work automatically
- **Dynamic content:** SPAs with heavy JS may need wait time

## Still Stuck?

1. Check [Tips & Tricks](./tips-and-tricks.md) for advanced usage
2. Review [MCP Integration](./mcp-integration.md) for server setup
3. See [Model Selection](./model-selection.md) for choosing the right model
4. File an issue with debug information
