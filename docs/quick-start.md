# Quick Start Guide

Get up and running with Ollama CLI in 5 minutes.

## Prerequisites

- **Deno** installed ([deno.land](https://deno.land))
- **Ollama** installed ([ollama.ai](https://ollama.ai))
- **Node.js/npm** (for MCP servers)

### Install Dependencies

```bash
# Install Deno (macOS/Linux)
curl -fsSL https://deno.land/install.sh | sh

# Install Ollama (macOS)
brew install ollama

# Install Ollama (Linux)
curl https://ollama.ai/install.sh | sh

# Verify installations
deno --version
ollama --version
node --version
```

## Installation

### 1. Clone Repository

```bash
git clone https://github.com/yourusername/ollama-cli.git
cd ollama-cli
```

### 2. Start Ollama

```bash
# Start Ollama server
ollama serve

# Or on Linux with systemd
systemctl start ollama
```

### 3. Pull a Model

```bash
# Recommended: Balanced model
ollama pull llama3.2:3b

# Verify it's available
ollama list
```

### 4. Test the CLI

```bash
# Start interactive chat
deno task dev chat
```

You should see:
```
╭─────────────────────────────────────────╮
│  Ollama CLI - Interactive Chat          │
╰─────────────────────────────────────────╯

Model: llama3.2:3b
Conversation: [id]

Commands: /help, /tools, /save, /export, /clear, /exit

You:
```

### 5. Try a Simple Chat

```
You: Hello! Can you help me?
Assistant: Hello! I'd be happy to help you...
```

## Add MCP Tools (Optional)

### Quick Setup: Browser Automation

```bash
# Start MCP configuration
deno task dev mcp

# Choose "Add server"
# Enter:
#   Name: playwright
#   Command: npx
#   Args: -y @automatalabs/mcp-server-playwright
```

Or manually edit `~/.ollama-cli/config.json`:

```json
{
  "mcpServers": {
    "playwright": {
      "command": "npx",
      "args": ["-y", "@automatalabs/mcp-server-playwright"]
    }
  }
}
```

### Test Tools

```bash
deno task dev chat

# You should see:
# "Connected to MCP server 'playwright' with 21 tools"

# Try it:
You: Navigate to google.com and take a screenshot
```

The model will automatically:
1. Call `browser_navigate` with the URL
2. Call `browser_take_screenshot`
3. Describe the results

## Basic Commands

### Interactive Chat

```bash
# Start chat with default model
deno task dev chat

# Use specific model
deno task dev chat -m llama3.2:3b

# Resume previous conversation
deno task dev chat -r <conversation-id>
```

### In-Chat Commands

While in chat:
- `/help` - Show available commands
- `/tools` - List MCP tools
- `/save` - Save conversation
- `/export` - Export to markdown
- `/clear` - Clear history
- `/exit` - Exit chat (also Ctrl+C)

### Model Management

```bash
# List and select models
deno task dev models

# Pull new model
ollama pull llama3.1:8b

# List installed models
ollama list
```

### MCP Management

```bash
# Manage MCP servers
deno task dev mcp

# Options:
# - Add server
# - Remove server
# - Test connection
# - Enable/disable servers
```

### Configuration

```bash
# View/edit configuration
deno task dev config

# Config stored at:
# ~/.ollama-cli/config.json
```

## Common Workflows

### Workflow 1: Simple Chat

```bash
deno task dev chat
```
```
You: What is the capital of France?
Assistant: The capital of France is Paris.

You: Tell me an interesting fact about it
Assistant: The Eiffel Tower was only meant to stand for 20 years...
```

### Workflow 2: Web Automation

```bash
# Ensure Playwright MCP is configured
deno task dev chat
```
```
You: Navigate to example.com and take a screenshot

🔧 Executing tool: browser_navigate
✅ Tool result: Navigated to https://example.com

🔧 Executing tool: browser_take_screenshot
✅ Tool result: Screenshot saved to /Users/.../screenshot.png