# Configuration Guide

Complete guide to configuring Ollama CLI.

## Configuration File

Config stored at: `~/.ollama-cli/config.json`

### Default Configuration

```json
{
  "selectedModel": "llama3.2:3b",
  "ollamaBaseUrl": "http://localhost:11434",
  "mcpServers": {},
  "historyPath": "~/.ollama-cli/history",
  "maxHistorySize": 100
}
```

## Configuration Options

### selectedModel

**Type:** `string` (optional)
**Default:** `null`

The default model to use for chat sessions.

```json
{
  "selectedModel": "llama3.2:3b"
}
```

If not set, you'll be prompted to select a model when starting chat.

**Change via CLI:**
```bash
deno task dev models
# Select "Set default model"
```

### ollamaBaseUrl

**Type:** `string`
**Default:** `"http://localhost:11434"`

URL of the Ollama server.

```json
{
  "ollamaBaseUrl": "http://localhost:11434"
}
```

**Use remote Ollama:**
```json
{
  "ollamaBaseUrl": "http://192.168.1.100:11434"
}
```

**Change via CLI:**
```bash
deno task dev config
```

### mcpServers

**Type:** `object`
**Default:** `{}`

MCP server configurations. See [MCP Integration Guide](./mcp-integration.md) for details.

```json
{
  "mcpServers": {
    "playwright": {
      "command": "npx",
      "args": ["-y", "@automatalabs/mcp-server-playwright"],
      "env": {},
      "disabled": false
    }
  }
}
```

**Change via CLI:**
```bash
deno task dev mcp
```

### historyPath

**Type:** `string`
**Default:** `"~/.ollama-cli/history"`

Directory where conversation history is stored.

```json
{
  "historyPath": "/custom/path/history"
}
```

**Manual change:**
Edit config file directly and restart CLI.

### maxHistorySize

**Type:** `number`
**Default:** `100`

Maximum number of conversations to keep.

```json
{
  "maxHistorySize": 50
}
```

Older conversations are automatically pruned.

## Managing Configuration

### View Current Config

```bash
deno task dev config
```

Shows all current settings.

### Edit Config File

```bash
# macOS/Linux
nano ~/.ollama-cli/config.json

# Or
code ~/.ollama-cli/config.json
```

Changes take effect on next CLI start.

### Reset to Defaults

```bash
# Backup first!
cp ~/.ollama-cli/config.json ~/.ollama-cli/config.json.backup

# Remove config
rm ~/.ollama-cli/config.json

# CLI will recreate with defaults on next run
deno task dev chat
```

### Validate Config

The CLI automatically validates config on startup. Invalid config will show errors and use defaults.

## MCP Server Configuration

See [MCP Integration Guide](./mcp-integration.md) for complete details.

### Basic Server

```json
{
  "mcpServers": {
    "server-name": {
      "command": "npx",
      "args": ["-y", "@package/mcp-server"]
    }
  }
}
```

### Server with Environment

```json
{
  "mcpServers": {
    "github": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-github"],
      "env": {
        "GITHUB_TOKEN": "ghp_your_token"
      }
    }
  }
}
```

### Disabled Server

```json
{
  "mcpServers": {
    "playwright": {
      "command": "npx",
      "args": ["-y", "@automatalabs/mcp-server-playwright"],
      "disabled": true
    }
  }
}
```

Server config preserved but not loaded.

## Advanced Configuration

### Custom Command Paths

Use absolute paths when needed:

```json
{
  "mcpServers": {
    "playwright": {
      "command": "/usr/local/bin/npx",
      "args": ["-y", "@automatalabs/mcp-server-playwright"]
    }
  }
}
```

### Local Development Servers

```json
{
  "mcpServers": {
    "my-server": {
      "command": "deno",
      "args": ["run", "--allow-all", "/path/to/server.ts"]
    }
  }
}
```

### Multiple Server Profiles

Create multiple config files:

```bash
# Production config
~/.ollama-cli/config.json

# Development config
~/.ollama-cli/config.dev.json

# Switch by copying:
cp ~/.ollama-cli/config.dev.json ~/.ollama-cli/config.json
```

## Environment Variables

### Ollama Configuration

```bash
# Ollama listens on custom port
export OLLAMA_HOST=0.0.0.0:11434

# Ollama uses specific models directory
export OLLAMA_MODELS=/custom/path/models

# Start Ollama with custom settings
ollama serve
```

Then update CLI config:
```json
{
  "ollamaBaseUrl": "http://localhost:11434"
}
```

### MCP Server Variables

Pass via `env` field:

```json
{
  "mcpServers": {
    "server": {
      "command": "npx",
      "args": ["-y", "@package/server"],
      "env": {
        "DEBUG": "true",
        "CUSTOM_VAR": "value"
      }
    }
  }
}
```

## Configuration Best Practices

### Security

1. **Never commit tokens:**
   ```bash
   # Add to .gitignore if tracking config
   .ollama-cli/config.json
   ```

2. **Use environment variables:**
   Reference from shell environment instead of hardcoding.

3. **Limit MCP access:**
   Only grant necessary permissions (e.g., specific filesystem paths).

### Performance

1. **Disable unused servers:**
   Set `disabled: true` instead of removing.

2. **Use local model:**
   Local Ollama faster than remote.

3. **Prune history:**
   Lower `maxHistorySize` if needed.

### Reliability

1. **Backup config:**
   ```bash
   cp ~/.ollama-cli/config.json ~/.ollama-cli/config.backup.json
   ```

2. **Test changes:**
   After config changes, test with simple command:
   ```bash
   deno task dev chat
   # Type: Hello
   # Verify everything works
   ```

3. **Version control:**
   Track config template without sensitive data:
   ```json
   {
     "selectedModel": "llama3.2:3b",
     "mcpServers": {
       "github": {
         "command": "npx",
         "args": ["-y", "@modelcontextprotocol/server-github"],
         "env": {
           "GITHUB_TOKEN": "REPLACE_ME"
         }
       }
     }
   }
   ```

## Troubleshooting

### Config Not Loading

**Check file location:**
```bash
ls -la ~/.ollama-cli/config.json
```

**Verify JSON syntax:**
```bash
cat ~/.ollama-cli/config.json | jq .
```

If errors, fix JSON syntax.

### Settings Not Persisting

**Check write permissions:**
```bash
ls -la ~/.ollama-cli/
chmod 755 ~/.ollama-cli
chmod 644 ~/.ollama-cli/config.json
```

### MCP Servers Not Connecting

**Test server command:**
```bash
npx -y @automatalabs/mcp-server-playwright
```

Should see initialization output.

**Check command path:**
```bash
which npx
# /usr/local/bin/npx

# Use full path in config if needed
```

## Configuration Examples

### Minimal Setup

```json
{
  "selectedModel": "llama3.2:3b",
  "mcpServers": {}
}
```

### Web Development

```json
{
  "selectedModel": "llama3.2:3b",
  "mcpServers": {
    "playwright": {
      "command": "npx",
      "args": ["-y", "@automatalabs/mcp-server-playwright"]
    },
    "filesystem": {
      "command": "npx",
      "args": [
        "-y",
        "@modelcontextprotocol/server-filesystem",
        "/Users/me/projects"
      ]
    }
  }
}
```

### Full-Featured

```json
{
  "selectedModel": "llama3.1:8b",
  "ollamaBaseUrl": "http://localhost:11434",
  "mcpServers": {
    "playwright": {
      "command": "npx",
      "args": ["-y", "@automatalabs/mcp-server-playwright"],
      "env": {
        "HEADLESS": "false"
      }
    },
    "filesystem": {
      "command": "npx",
      "args": [
        "-y",
        "@modelcontextprotocol/server-filesystem",
        "/Users/me/projects",
        "/Users/me/documents"
      ]
    },
    "github": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-github"],
      "env": {
        "GITHUB_TOKEN": "ghp_xxx"
      }
    },
    "postgres": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-postgres"],
      "env": {
        "POSTGRES_CONNECTION_STRING": "postgresql://localhost/mydb"
      },
      "disabled": true
    }
  },
  "historyPath": "~/.ollama-cli/history",
  "maxHistorySize": 100
}
```

## Next Steps

- [MCP Integration](./mcp-integration.md) - Configure MCP servers
- [Tips & Tricks](./tips-and-tricks.md) - Advanced usage
- [Troubleshooting](./troubleshooting.md) - Fix common issues
