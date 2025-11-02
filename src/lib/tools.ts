import type { MCPTool, OllamaMessage, OllamaTool, ToolCall } from "../types.ts";
import type { MCPManager } from "./mcp_manager.ts";
import { bold, cyan, green, red, yellow } from "@std/fmt/colors";

export class ToolExecutor {
  constructor(private mcpManager: MCPManager) {}

  /**
   * Convert MCP tools to Ollama tool format
   */
  convertMCPToolsToOllama(mcpTools: MCPTool[]): OllamaTool[] {
    return mcpTools.map((tool) => ({
      type: "function",
      function: {
        name: tool.name,
        description: tool.description || "",
        parameters: tool.inputSchema || {},
      },
    }));
  }

  /**
   * Check if a message contains tool calls
   */
  hasToolCalls(message: OllamaMessage): boolean {
    return !!message.tool_calls && message.tool_calls.length > 0;
  }

  /**
   * Execute all tool calls in a message and return tool response messages
   */
  async executeToolCalls(toolCalls: ToolCall[]): Promise<OllamaMessage[]> {
    const toolMessages: OllamaMessage[] = [];

    for (const toolCall of toolCalls) {
      try {
        console.log(cyan(`\n🔧 Executing tool: ${bold(toolCall.function.name)}`));

        // Parse arguments
        let args: Record<string, unknown> = {};
        try {
          if (typeof toolCall.function.arguments === "string") {
            args = JSON.parse(toolCall.function.arguments);
          } else {
            args = toolCall.function.arguments as Record<string, unknown>;
          }
        } catch (e) {
          console.error(red(`Failed to parse tool arguments: ${e.message}`));
          toolMessages.push({
            role: "tool",
            content: JSON.stringify({
              error: `Invalid arguments: ${e.message}`,
            }),
          });
          continue;
        }

        // Execute the tool via MCP
        const result = await this.mcpManager.executeTool(
          toolCall.function.name,
          args,
        );

        // Format the result
        let resultText = "";
        for (const item of result.content) {
          if (item.type === "text" && item.text) {
            resultText += item.text;
          } else if (item.type === "image" && item.data) {
            resultText += `[Image: ${item.mimeType || "unknown"}]`;
          } else if (item.type === "resource" && item.text) {
            resultText += item.text;
          }
        }

        if (result.isError) {
          console.log(red(`❌ Tool error: ${resultText}`));
        } else {
          console.log(green(`✅ Tool result: ${resultText.substring(0, 200)}${resultText.length > 200 ? "..." : ""}`));
        }

        toolMessages.push({
          role: "tool",
          content: resultText || "Tool executed successfully",
        });
      } catch (error) {
        console.error(red(`Failed to execute tool '${toolCall.function.name}': ${error.message}`));
        toolMessages.push({
          role: "tool",
          content: JSON.stringify({
            error: error.message,
          }),
        });
      }
    }

    return toolMessages;
  }

  /**
   * Print available tools
   */
  printAvailableTools(): void {
    const tools = this.mcpManager.getAllTools();
    const servers = this.mcpManager.getConnectedServers();

    if (servers.length === 0) {
      console.log(yellow("No MCP servers connected"));
      return;
    }

    console.log(bold("\n📦 Connected MCP Servers:"));
    for (const serverName of servers) {
      const serverTools = this.mcpManager.getServerTools(serverName);
      console.log(cyan(`\n  ${serverName} (${serverTools.length} tools):`));
      for (const tool of serverTools) {
        console.log(`    • ${green(tool.name)}: ${tool.description || "No description"}`);
      }
    }
    console.log();
  }
}
