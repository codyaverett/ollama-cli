# Ollama CLI Documentation

Welcome to the Ollama CLI documentation! This interactive chat interface brings Claude Code-like capabilities to local Ollama models with MCP (Model Context Protocol) integration.

## Documentation Index

- [Quick Start Guide](./quick-start.md) - Get up and running in minutes
- [Configuration](./configuration.md) - Configure models, MCP servers, and settings
- [MCP Integration](./mcp-integration.md) - Connect and use MCP servers for tool calling
- [Tips & Tricks](./tips-and-tricks.md) - Advanced usage patterns and optimizations
- [Troubleshooting](./troubleshooting.md) - Common issues and solutions
- [Model Selection](./model-selection.md) - Choosing the right model for your needs

## Features

- **Interactive Chat** - Streaming responses with conversation history
- **Tool Calling** - Execute MCP tools automatically when relevant
- **Model Selection** - Switch between Ollama models on the fly
- **Conversation Management** - Save, resume, and export conversations
- **MCP Server Management** - Add, remove, test, and configure MCP servers

## System Requirements

- **Deno** - JavaScript/TypeScript runtime
- **Ollama** - Local LLM server
- **Memory** - Depends on model size (2-8GB recommended)

## Quick Commands

```bash
# Start interactive chat
deno task dev chat

# Select a different model
deno task dev chat -m llama3.2:3b

# Resume a conversation
deno task dev chat -r <conversation-id>

# Manage models
deno task dev models

# Manage MCP servers
deno task dev mcp

# View configuration
deno task dev config
```

## Contributing

Found an issue or want to contribute? Check out the main README for contribution guidelines.
