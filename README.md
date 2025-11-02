# Ollama CLI

An interactive CLI for Ollama with MCP (Model Context Protocol) server integration, inspired by Claude Code.

## Features

- 🤖 **Interactive Chat** - Stream responses from Ollama models in real-time
- 🔧 **MCP Integration** - Connect to MCP servers and use tools automatically
- 📊 **Model Management** - List, select, and pull Ollama models
- 💾 **Conversation History** - Save and resume conversations
- ⚙️ **Easy Configuration** - Manage MCP servers and settings via CLI or config file
- 📤 **Export** - Export conversations to Markdown

## Prerequisites

- [Deno](https://deno.land/) v1.37 or higher
- [Ollama](https://ollama.ai/) running locally or remotely
- (Optional) MCP servers for tool functionality

## Installation

### Install from source

```bash
# Clone the repository
git clone https://github.com/yourusername/ollama-cli.git
cd ollama-cli

# Install the CLI globally
deno task install
```

This will create an `ollama-cli` command available in your PATH.

### Run directly

```bash
deno task dev chat
```

## Quick Start

1. **Make sure Ollama is running:**
   ```bash
   ollama serve
   ```

2. **Pull a model (if you haven't already):**
   ```bash
   ollama pull llama2
   # or use the CLI
   ollama-cli models
   ```

3. **Start chatting:**
   ```bash
   ollama-cli chat
   ```

## Usage

### Chat Command

Start an interactive chat session:

```bash
ollama-cli chat                    # Use default model
ollama-cli chat -m mistral         # Specify model
ollama-cli chat -r <conversation-id>  # Resume conversation
```

#### Chat Commands

While in a chat session, you can use these commands:

- `/help` - Show available commands
- `/tools` - List available MCP tools
- `/save` - Save current conversation
- `/export` - Export conversation to Markdown
- `/clear` - Clear conversation history
- `/exit` - Exit chat

### Model Management

```bash
ollama-cli models
```

Interactive menu to:
- List available models
- Select default model
- Pull new models from Ollama registry

### MCP Server Management

```bash
ollama-cli mcp
```

Interactive menu to:
- List configured MCP servers
- Add new servers
- Remove servers
- Enable/disable servers
- Test server connections

#### Example MCP Server Configuration

Add an MCP server interactively or edit `~/.ollama-cli/config.json`:

```json
{
  "mcpServers": {
    "filesystem": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-filesystem", "/path/to/allowed/directory"]
    },
    "sqlite": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-sqlite", "--db-path", "/path/to/database.db"]
    },
    "brave-search": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-brave-search"],
      "env": {
        "BRAVE_API_KEY": "your-api-key-here"
      }
    }
  }
}
```

### Configuration

```bash
ollama-cli config
```

Interactive menu to:
- View current configuration
- Edit Ollama base URL
- Open config file in editor

#### Configuration File

Located at `~/.ollama-cli/config.json`:

```json
{
  "selectedModel": "llama2",
  "ollamaBaseUrl": "http://localhost:11434",
  "mcpServers": {},
  "historyPath": "/Users/you/.ollama-cli/history",
  "maxHistorySize": 100
}
```

## MCP Tool Calling

When MCP servers are connected, the CLI automatically:

1. Discovers available tools from connected servers
2. Provides tool schemas to Ollama during chat
3. Executes tools when Ollama requests them
4. Returns results back to Ollama for processing
5. Displays tool execution in the chat interface

Example flow:

```
You: What files are in my documents folder?

🔧 Executing tool: list_directory
✅ Tool result: Found 5 files: report.pdf, notes.txt...