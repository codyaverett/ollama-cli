# MCP Integration Guide

Learn how to add, configure, and use Model Context Protocol (MCP) servers with Ollama CLI.

## What is MCP?

**Model Context Protocol** is a standard for connecting AI models to external tools and data sources. MCP servers provide tools that models can call to:

- Browse the web (Playwright)
- Access files (Filesystem)
- Query databases (PostgreSQL, SQLite)
- Interact with APIs (GitHub, Slack, etc.)
- And much more!

## Quick Start

### 1. Find MCP Servers

Browse available MCP servers:
- [MCP Servers Repository](https://github.com/modelcontextprotocol/servers)
- [MCP Server Registry](https://github.com/punkpeye/awesome-mcp-servers)
- npm: Search for `@modelcontextprotocol/server-*`

### 2. Add Server to Config

```bash
deno task dev mcp
# Choose "Add server"
# Follow prompts
```

Or manually edit `~/.ollama-cli/config.json`:

```json
{
  "mcpServers": {
    "server-name": {
      "command": "npx",
      "args": ["-y", "@package/mcp-server"],
      "env": {}
    }
  }
}
```

### 3. Test the Server

```bash
deno task dev chat

# Server connects on startup
# Tools appear in /tools list
```

## Popular MCP Servers

### Browser Automation (Playwright)

**Use case:** Web scraping, testing, screenshots

```json
{
  "playwright": {
    "command": "npx",
    "args": ["-y", "@automatalabs/mcp-server-playwright"],
    "env": {
      "HEADLESS": "false"
    }
  }
}
```

**Available tools:**
- `browser_navigate` - Go to URL
- `browser_take_screenshot` - Capture page
- `browser_click` - Click elements
- `browser_fill_form` - Fill forms
- `browser_evaluate` - Run JavaScript
- And 15+ more!

**Example usage:**
```
You: Navigate to github.com and take a screenshot
You: Go to example.com, click the "More" button, then screenshot
```

### Filesystem Access

**Use case:** Read/write files, search directories

```json
{
  "filesystem": {
    "command": "npx",
    "args": [
      "-y",
      "@modelcontextprotocol/server-filesystem",
      "/allowed/path1",
      "/allowed/path2"
    ]
  }
}
```

**Security note:** Only paths listed in args are accessible!

**Available tools:**
- `read_file` - Read file contents
- `write_file` - Write to file
- `list_directory` - List files
- `search_files` - Search by pattern
- `get_file_info` - File metadata

**Example usage:**
```
You: Read the contents of /Users/me/docs/notes.txt
You: Search for all .js files in /Users/me/projects
You: Write "Hello World" to /tmp/test.txt
```

### GitHub Integration

**Use case:** Repository management, issues, PRs

```json
{
  "github": {
    "command": "npx",
    "args": ["-y", "@modelcontextprotocol/server-github"],
    "env": {
      "GITHUB_TOKEN": "ghp_your_token_here"
    }
  }
}
```

**Get token:** [github.com/settings/tokens](https://github.com/settings/tokens)

**Available tools:**
- `create_issue` - Create issues
- `create_pull_request` - Create PRs
- `get_file_contents` - Read repo files
- `search_repositories` - Find repos
- `fork_repository` - Fork repos

**Example usage:**
```
You: Create an issue on myuser/myrepo titled "Bug: Login fails"
You: Search for repositories about "deno mcp"
You: Read the README from anthropics/courses
```

### PostgreSQL Database

**Use case:** Query and manage PostgreSQL databases

```json
{
  "postgres": {
    "command": "npx",
    "args": ["-y", "@modelcontextprotocol/server-postgres"],
    "env": {
      "POSTGRES_CONNECTION_STRING": "postgresql://user:pass@localhost:5432/dbname"
    }
  }
}
```

**Available tools:**
- `query` - Execute SQL queries
- `list_tables` - Show tables
- `describe_table` - Table schema
- `execute` - Run SQL commands

**Example usage:**
```
You: List all tables in the database
You: Query the users table for emails
You: Describe the schema of the orders table
```

### Slack Integration

**Use case:** Send messages, read channels

```json
{
  "slack": {
    "command": "npx",
    "args": ["-y", "@modelcontextprotocol/server-slack"],
    "env": {
      "SLACK_BOT_TOKEN": "xoxb-your-token",
      "SLACK_TEAM_ID": "T01234567"
    }
  }
}
```

**Available tools:**
- `send_message` - Post to channels
- `list_channels` - Get channels
- `read_thread` - Read conversations

**Example usage:**
```
You: Send "Build complete!" to #engineering
You: List all channels
```

### Google Drive

**Use case:** Access and manage Drive files

```json
{
  "gdrive": {
    "command": "npx",
    "args": ["-y", "@modelcontextprotocol/server-gdrive"],
    "env": {
      "GDRIVE_CREDENTIALS": "/path/to/credentials.json"
    }
  }
}
```

**Available tools:**
- `list_files` - List Drive files
- `read_file` - Download file
- `upload_file` - Upload file
- `search_files` - Search Drive

**Example usage:**
```
You: List files in my Google Drive
You: Search for spreadsheets about "budget"
```

### Memory/Notes

**Use case:** Persistent memory across conversations

```json
{
  "memory": {
    "command": "npx",
    "args": ["-y", "@modelcontextprotocol/server-memory"]
  }
}
```

**Available tools:**
- `store_memory` - Save information
- `recall_memory` - Retrieve information
- `list_memories` - Show all memories

**Example usage:**
```
You: Remember that my favorite color is blue
You: What's my favorite color?
You: List everything you remember about me
```

## Configuration Details

### Basic Configuration

```json
{
  "mcpServers": {
    "server-name": {
      "command": "npx",
      "args": ["-y", "@package/name"],
      "env": {},
      "disabled": false
    }
  }
}
```

**Fields:**
- `command` - Executable to run (usually `npx`)
- `args` - Arguments array
- `env` - Environment variables (optional)
- `disabled` - Temporarily disable without removing (optional)

### Environment Variables

Pass sensitive data like API keys:

```json
{
  "github": {
    "command": "npx",
    "args": ["-y", "@modelcontextprotocol/server-github"],
    "env": {
      "GITHUB_TOKEN": "ghp_your_token_here",
      "DEBUG": "true"
    }
  }
}
```

**Security tip:** Store tokens in environment and reference them:

```bash
# In ~/.zshrc or ~/.bashrc
export GITHUB_TOKEN="ghp_your_token_here"
```

Then use in Node/Deno scripts that modify config.

### Multiple Servers

Run multiple servers simultaneously:

```json
{
  "mcpServers": {
    "playwright": {
      "command": "npx",
      "args": ["-y", "@automatalabs/mcp-server-playwright"]
    },
    "filesystem": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-filesystem", "/Users/me"]
    },
    "github": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-github"],
      "env": {
        "GITHUB_TOKEN": "ghp_xxx"
      }
    }
  }
}
```

All tools from all servers are available to the model.

### Temporary Disable

Keep configuration but disable temporarily:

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

## Tool Discovery

### List Available Tools

```bash
deno task dev chat

# In chat:
/tools
```

Shows all tools from all connected servers.

### View Tool Details

Each tool has:
- **Name** - Identifier (e.g., `browser_navigate`)
- **Description** - What it does
- **Parameters** - Required/optional inputs

The model sees these and decides when to call them.

## Using Tools in Chat

### Natural Language

```
You: Take a screenshot of google.com
```

Model understands intent and:
1. Calls `browser_navigate` with URL
2. Calls `browser_take_screenshot`
3. Returns results

### Explicit Instructions

```
You: Use the browser tools to:
1. Navigate to example.com
2. Click the "About" link
3. Take a screenshot
```

More explicit = more reliable for smaller models.

### Chaining Operations

```
You: Go to github.com, search for "deno",
     screenshot the results, then click the first repository
```

Model chains tools automatically based on task.

## Advanced Configuration

### Custom Command Paths

Use full paths if `npx` not in PATH:

```json
{
  "playwright": {
    "command": "/usr/local/bin/npx",
    "args": ["-y", "@automatalabs/mcp-server-playwright"]
  }
}
```

### Local MCP Servers

Run locally developed servers:

```json
{
  "my-server": {
    "command": "node",
    "args": ["/path/to/my-server/index.js"]
  }
}
```

Or with Deno:

```json
{
  "my-server": {
    "command": "deno",
    "args": ["run", "--allow-all", "/path/to/server.ts"]
  }
}
```

### Debug Mode

Enable debug output from MCP server:

```json
{
  "playwright": {
    "command": "npx",
    "args": ["-y", "@automatalabs/mcp-server-playwright"],
    "env": {
      "DEBUG": "*",
      "NODE_ENV": "development"
    }
  }
}
```

### Playwright-Specific Config

```json
{
  "playwright": {
    "command": "npx",
    "args": ["-y", "@automatalabs/mcp-server-playwright"],
    "env": {
      "BROWSER": "chromium",           // or "firefox", "webkit"
      "HEADLESS": "false",             // Show browser window
      "DOWNLOADS_DIR": "/path/to/downloads",
      "VIEWPORT_WIDTH": "1920",
      "VIEWPORT_HEIGHT": "1080"
    }
  }
}
```

## Testing MCP Servers

### Manual Test

```bash
# Run server directly
npx -y @automatalabs/mcp-server-playwright

# Should see:
# - JSON-RPC initialization
# - Available tools list
```

### In-CLI Test

```bash
deno task dev mcp
# Choose "Test server"
# Select server to test
```

Shows connection status and tool count.

### Debug Connection

If server fails to connect:

1. **Test command manually:**
   ```bash
   npx -y @modelcontextprotocol/server-github
   ```

2. **Check Node/npm:**
   ```bash
   node --version
   npm --version
   npx --version
   ```

3. **Check permissions:**
   ```bash
   chmod +x $(which npx)
   ```

4. **View error logs:**
   Look for error messages in CLI output during connection.

## Building Custom MCP Servers

### Quick Start Template

```typescript
// my-server.ts
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";

const server = new Server({
  name: "my-custom-server",
  version: "1.0.0"
}, {
  capabilities: {
    tools: {}
  }
});

// Define tools
server.setRequestHandler("tools/list", async () => ({
  tools: [{
    name: "my_tool",
    description: "Does something useful",
    inputSchema: {
      type: "object",
      properties: {
        input: {
          type: "string",
          description: "Input parameter"
        }
      },
      required: ["input"]
    }
  }]
}));

// Handle tool calls
server.setRequestHandler("tools/call", async (request) => {
  if (request.params.name === "my_tool") {
    const input = request.params.arguments?.input;

    return {
      content: [{
        type: "text",
        text: `Processed: ${input}`
      }]
    };
  }

  throw new Error(`Unknown tool: ${request.params.name}`);
});

// Start server
const transport = new StdioServerTransport();
await server.connect(transport);
```

### Use Custom Server

```json
{
  "my-server": {
    "command": "deno",
    "args": ["run", "--allow-all", "/path/to/my-server.ts"]
  }
}
```

### Learn More

- [MCP Specification](https://spec.modelcontextprotocol.io/)
- [MCP SDK Documentation](https://github.com/modelcontextprotocol/sdk)
- [Example Servers](https://github.com/modelcontextprotocol/servers)

## Best Practices

### Security

1. **Limit filesystem access:**
   ```json
   {
     "filesystem": {
       "args": [
         "@modelcontextprotocol/server-filesystem",
         "/safe/path"  // Only this path accessible
       ]
     }
   }
   ```

2. **Use environment variables for secrets:**
   Never commit tokens to git!

3. **Review tool capabilities:**
   Understand what each tool can do before enabling.

4. **Disable unused servers:**
   Reduce attack surface by disabling what you don't need.

### Performance

1. **Only enable needed servers:**
   Each server adds startup time.

2. **Use `disabled` for temporary:**
   Instead of removing config.

3. **Local servers are faster:**
   Local installations faster than `npx -y`.

### Reliability

1. **Test servers individually:**
   Before using in chat.

2. **Check for updates:**
   ```bash
   npm info @modelcontextprotocol/server-filesystem version
   ```

3. **Handle failures gracefully:**
   Model will see tool errors and can retry.

## Troubleshooting

### Server Won't Connect

See [Troubleshooting Guide](./troubleshooting.md#mcp-server-connection-failed)

### Tools Not Working

1. **Check server connected:**
   Look for "Connected to MCP server..." on startup

2. **Verify tools listed:**
   Use `/tools` command

3. **Check model size:**
   Use ≥3B model for reliable tool calling

### Tool Calls Failing

1. **Check tool arguments:**
   Model may provide wrong format

2. **Enable debug mode:**
   Add `DEBUG: "*"` to env

3. **Test tool manually:**
   Run server directly and examine errors

## Popular Combinations

### Web Development

```json
{
  "playwright": { /* browser automation */ },
  "filesystem": { /* file access */ },
  "github": { /* git integration */ }
}
```

### Data Analysis

```json
{
  "postgres": { /* database */ },
  "filesystem": { /* read CSV */ },
  "memory": { /* track insights */ }
}
```

### DevOps

```json
{
  "github": { /* repos */ },
  "slack": { /* notifications */ },
  "filesystem": { /* configs */ }
}
```

## Community Servers

Find more community MCP servers:

- [Awesome MCP Servers](https://github.com/punkpeye/awesome-mcp-servers)
- [MCP Servers Repository](https://github.com/modelcontextprotocol/servers)
- npm: Search for "mcp-server"

## Next Steps

- [Tips & Tricks](./tips-and-tricks.md) - Advanced usage patterns
- [Model Selection](./model-selection.md) - Choose the right model for tool calling
- [Troubleshooting](./troubleshooting.md) - Fix common MCP issues
