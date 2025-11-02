import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import type { MCPServerConfig, MCPTool, MCPToolResult } from "../types.ts";

interface ConnectedServer {
  client: Client;
  transport: StdioClientTransport;
  tools: MCPTool[];
}

export class MCPManager {
  private servers: Map<string, ConnectedServer> = new Map();

  async connectServer(name: string, config: MCPServerConfig): Promise<void> {
    if (config.disabled) {
      return;
    }

    try {
      const transport = new StdioClientTransport({
        command: config.command,
        args: config.args || [],
        env: config.env,
      });

      const client = new Client({
        name: "ollama-cli",
        version: "0.1.0",
      }, {
        capabilities: {
          tools: {},
        },
      });

      await client.connect(transport);

      // List available tools
      const toolsResult = await client.listTools();
      const tools: MCPTool[] = toolsResult.tools.map((tool: any) => ({
        name: tool.name,
        description: tool.description,
        inputSchema: tool.inputSchema,
      }));

      this.servers.set(name, { client, transport, tools });

      console.log(`Connected to MCP server '${name}' with ${tools.length} tools`);
    } catch (error) {
      console.error(`Failed to connect to MCP server '${name}': ${error.message}`);
      throw error;
    }
  }

  async disconnectServer(name: string): Promise<void> {
    const server = this.servers.get(name);
    if (server) {
      try {
        await server.client.close();
        this.servers.delete(name);
        console.log(`Disconnected from MCP server '${name}'`);
      } catch (error) {
        console.error(`Error disconnecting from '${name}': ${error.message}`);
      }
    }
  }

  async disconnectAll(): Promise<void> {
    const disconnectPromises = Array.from(this.servers.keys()).map((name) =>
      this.disconnectServer(name)
    );
    await Promise.all(disconnectPromises);
  }

  getAllTools(): MCPTool[] {
    const allTools: MCPTool[] = [];
    for (const server of this.servers.values()) {
      allTools.push(...server.tools);
    }
    return allTools;
  }

  getServerTools(serverName: string): MCPTool[] {
    const server = this.servers.get(serverName);
    return server ? [...server.tools] : [];
  }

  getConnectedServers(): string[] {
    return Array.from(this.servers.keys());
  }

  async executeTool(
    toolName: string,
    args: Record<string, unknown>,
  ): Promise<MCPToolResult> {
    // Find which server has this tool
    let targetServer: ConnectedServer | undefined;
    let targetServerName: string | undefined;

    for (const [name, server] of this.servers.entries()) {
      if (server.tools.some((tool) => tool.name === toolName)) {
        targetServer = server;
        targetServerName = name;
        break;
      }
    }

    if (!targetServer || !targetServerName) {
      throw new Error(`Tool '${toolName}' not found in any connected MCP server`);
    }

    try {
      const result = await targetServer.client.callTool({
        name: toolName,
        arguments: args,
      });

      return {
        content: result.content || [],
        isError: result.isError,
      };
    } catch (error) {
      console.error(`Error executing tool '${toolName}': ${error.message}`);
      return {
        content: [{
          type: "text",
          text: `Error: ${error.message}`,
        }],
        isError: true,
      };
    }
  }

  hasTools(): boolean {
    return this.servers.size > 0 && this.getAllTools().length > 0;
  }
}
