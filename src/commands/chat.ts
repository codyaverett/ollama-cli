import { Command } from "@cliffy/command";
import { Input, Select } from "@cliffy/prompt";
import { bold, cyan, dim, green, magenta, red, yellow } from "@std/fmt/colors";
import { OllamaClient } from "../lib/ollama.ts";
import { MCPManager } from "../lib/mcp_manager.ts";
import { ToolExecutor } from "../lib/tools.ts";
import { HistoryManager } from "../lib/history.ts";
import { getConfig } from "../lib/config.ts";
import type { Conversation, OllamaMessage } from "../types.ts";

export const chatCommand = new Command()
  .name("chat")
  .description("Start interactive chat session")
  .option("-m, --model <model:string>", "Specify model to use")
  .option("-r, --resume <id:string>", "Resume conversation by ID")
  .action(async (options) => {
    await startChat(options.model, options.resume);
  });

/**
 * Check if a model supports tool calling
 */
function supportsToolCalling(model: string): boolean {
  const modelLower = model.toLowerCase();

  // Models known to support tool calling
  const supportedPrefixes = [
    'llama3.1',
    'llama3.2',
    'qwen2.5',
    'qwen3',
    'mistral',
    'mixtral',
    'command-r',
    'firefunction',
    'codellama',
  ];

  // Models known to NOT support tool calling
  const unsupportedPrefixes = [
    'gemma',
    'phi',
    'tinyllama',
    'orca',
    'vicuna',
    'llama2',  // Llama 2 doesn't support tools
  ];

  // Check if unsupported
  for (const prefix of unsupportedPrefixes) {
    if (modelLower.startsWith(prefix)) {
      return false;
    }
  }

  // Check if supported
  for (const prefix of supportedPrefixes) {
    if (modelLower.startsWith(prefix)) {
      return true;
    }
  }

  // Default to true and let Ollama handle errors
  // (allows new models to work by default)
  return true;
}

/**
 * Check if a task appears incomplete based on user request and tool calls
 */
function checkIfTaskIncomplete(
  userInput: string,
  toolCalls: ToolCall[],
): boolean {
  const input = userInput.toLowerCase();
  const calledTools = toolCalls.map((tc) => tc.function.name);

  // Screenshot requested but not taken
  if (
    (input.includes("screenshot") || input.includes("capture")) &&
    calledTools.includes("browser_navigate") &&
    !calledTools.includes("browser_take_screenshot")
  ) {
    return true;
  }

  // Click requested but not performed
  if (
    (input.includes("click") || input.includes("press")) &&
    calledTools.includes("browser_navigate") &&
    !calledTools.includes("browser_click")
  ) {
    return true;
  }

  // Fill/type requested but not performed
  if (
    (input.includes("fill") || input.includes("type") || input.includes("enter")) &&
    calledTools.includes("browser_navigate") &&
    !calledTools.includes("browser_fill_form") &&
    !calledTools.includes("browser_type")
  ) {
    return true;
  }

  return false;
}

async function startChat(modelOverride?: string, resumeId?: string): Promise<void> {
  const config = await getConfig();

  // Initialize Ollama client
  const client = new OllamaClient(config.getOllamaBaseUrl());

  // Check Ollama connection
  if (!await client.checkHealth()) {
    console.error(red("❌ Cannot connect to Ollama. Is it running?"));
    console.log(yellow(`Expected URL: ${config.getOllamaBaseUrl()}`));
    Deno.exit(1);
  }

  // Determine model to use
  let model = modelOverride || config.getSelectedModel();

  if (!model) {
    const models = await client.listModels();
    if (models.length === 0) {
      console.error(red("❌ No models available. Pull a model first with: ollama-cli models"));
      Deno.exit(1);
    }

    model = await Select.prompt({
      message: "Select a model:",
      options: models.map((m) => m.name),
    });
  }

  // Initialize MCP Manager
  const mcpManager = new MCPManager();
  const mcpServers = config.getMCPServers();

  console.log(cyan("\n🔌 Connecting to MCP servers...\n"));

  for (const [name, serverConfig] of Object.entries(mcpServers)) {
    try {
      await mcpManager.connectServer(name, serverConfig);
    } catch (error) {
      console.log(yellow(`⚠️  Failed to connect to '${name}': ${error.message}`));
    }
  }

  // Initialize Tool Executor
  const toolExecutor = new ToolExecutor(mcpManager);

  // Initialize History Manager
  const historyManager = new HistoryManager(config.getHistoryPath());
  await historyManager.init();

  // Load or create conversation
  let conversation: Conversation;

  if (resumeId) {
    const loaded = await historyManager.loadConversation(resumeId);
    if (!loaded) {
      console.error(red(`❌ Conversation '${resumeId}' not found`));
      Deno.exit(1);
    }
    conversation = loaded;
    console.log(green(`✅ Resumed conversation: ${conversation.title}`));
  } else {
    conversation = await historyManager.createConversation(model);

    // Add system message to guide tool usage (only for models that support tools)
    if (supportsToolCalling(model) && mcpManager.hasTools()) {
      const systemMessage: OllamaMessage = {
        role: "system",
        content: `You are a helpful assistant with access to browser automation tools via MCP (Model Context Protocol).

CRITICAL: When a user asks you to perform multiple operations (like "take a screenshot of [URL]"), you MUST complete ALL steps:

For "take a screenshot of [URL]" requests:
1. FIRST: Call browser_navigate with the URL
2. SECOND: After navigation succeeds, call browser_take_screenshot
3. THIRD: Describe the results to the user

For "go to [URL] and [action]" requests:
1. FIRST: Call browser_navigate with the URL
2. SECOND: After navigation succeeds, perform the requested action
3. THIRD: Report the results

DO NOT STOP after just navigation - complete the FULL requested task.

Browser tool prerequisites:
- browser_take_screenshot REQUIRES browser_navigate first
- browser_click REQUIRES browser_navigate first
- browser_fill_form REQUIRES browser_navigate first
- browser_evaluate REQUIRES browser_navigate first

If you only navigate without completing the user's full request, you have FAILED the task.

Available tools:
- Navigation: browser_navigate, browser_navigate_back
- Screenshots: browser_take_screenshot (MUST navigate first)
- Interaction: browser_click, browser_type, browser_fill_form
- Inspection: browser_snapshot, browser_console_messages, browser_network_requests`,
      };
      conversation.messages.push(systemMessage);
    }
  }

  // Print welcome message
  console.log(bold(cyan("\n╭─────────────────────────────────────────╮")));
  console.log(bold(cyan("│  Ollama CLI - Interactive Chat          │")));
  console.log(bold(cyan("╰─────────────────────────────────────────╯\n")));
  console.log(`${bold("Model:")} ${green(model)}`);
  console.log(`${bold("Conversation:")} ${conversation.id}`);

  if (mcpManager.hasTools()) {
    if (supportsToolCalling(model)) {
      toolExecutor.printAvailableTools();
    } else {
      console.log(yellow(`\n⚠️  Note: Model '${model}' does not support tool calling.`));
      console.log(yellow("    MCP tools will not be available for this model."));
      console.log(yellow("    Consider using: llama3.1:8b, qwen3:8b, or mistral:7b\n"));
    }
  } else {
    console.log(yellow("\n⚠️  No MCP tools available. Configure servers with: ollama-cli mcp\n"));
  }

  console.log(dim("Commands: /help, /tools, /save, /export, /clear, /exit\n"));

  // Main chat loop
  while (true) {
    try {
      const userInput = await Input.prompt({
        message: cyan("You:"),
      });

      if (!userInput.trim()) continue;

      // Handle special commands
      if (userInput.startsWith("/")) {
        const handled = await handleCommand(
          userInput,
          conversation,
          historyManager,
          toolExecutor,
        );
        if (handled === "exit") break;
        continue;
      }

      // Add user message
      const userMessage: OllamaMessage = {
        role: "user",
        content: userInput,
      };
      conversation.messages.push(userMessage);

      // Get available tools (only if model supports them)
      const tools = mcpManager.hasTools() && supportsToolCalling(model)
        ? toolExecutor.convertMCPToolsToOllama(mcpManager.getAllTools())
        : undefined;

      if (tools) {
        console.log(dim(`[Debug] Sending ${tools.length} tools to model`));
      } else {
        console.log(dim("[Debug] No tools available for this request"));
      }

      // Stream assistant response
      console.log(magenta("\nAssistant: "));

      let fullResponse = "";
      let assistantMessage: OllamaMessage | null = null;

      const stream = client.chatStream(model, conversation.messages, tools);

      for await (const chunk of stream) {
        if (typeof chunk === "string") {
          Deno.stdout.writeSync(new TextEncoder().encode(chunk));
          fullResponse += chunk;
        } else {
          // This is the final OllamaMessage with tool_calls
          assistantMessage = chunk;
        }
      }

      console.log("\n");

      // Use the final message from stream or construct one
      if (!assistantMessage) {
        assistantMessage = {
          role: "assistant",
          content: fullResponse,
        };
      }

      conversation.messages.push(assistantMessage);

      // Handle tool calls
      if (toolExecutor.hasToolCalls(assistantMessage)) {
        console.log(dim(`\n[Debug] Model called ${assistantMessage.tool_calls!.length} tool(s):`));
        for (const tc of assistantMessage.tool_calls!) {
          console.log(dim(`  - ${tc.function.name}`));
        }

        const toolMessages = await toolExecutor.executeToolCalls(
          assistantMessage.tool_calls!,
        );

        // Add tool results to conversation
        conversation.messages.push(...toolMessages);

        // Check if we need to prompt for task completion
        const needsContinuation = checkIfTaskIncomplete(
          userInput,
          assistantMessage.tool_calls!,
        );

        if (needsContinuation) {
          console.log(dim("[Debug] Task incomplete - prompting continuation"));
          // Add a subtle hint to complete the task
          conversation.messages.push({
            role: "user",
            content: "Please continue and complete the full task I requested.",
          });
        }
        // Get follow-up response from model with tool results
        console.log(magenta("\nAssistant (with tool results): "));

        fullResponse = "";
        assistantMessage = null;

        const followUpStream = client.chatStream(
          model,
          conversation.messages,
          tools,
        );

        for await (const chunk of followUpStream) {
          if (typeof chunk === "string") {
            Deno.stdout.writeSync(new TextEncoder().encode(chunk));
            fullResponse += chunk;
          } else if (chunk) {
            assistantMessage = chunk;
          }
        }

        console.log("\n");

        if (!assistantMessage) {
          assistantMessage = {
            role: "assistant",
            content: fullResponse,
          };
        }

        conversation.messages.push(assistantMessage);
      } else {
        console.log(dim("[Debug] No tool calls detected in response"));
      }

      // Auto-save conversation
      await historyManager.saveConversation(conversation);
    } catch (error) {
      if (error.message === "User cancelled the input") {
        console.log(yellow("\n\nExiting..."));
        break;
      }
      console.error(red(`\n❌ Error: ${error.message}\n`));
    }
  }

  // Cleanup
  await mcpManager.disconnectAll();
  console.log(green("\n✅ Conversation saved. Goodbye!\n"));
}

async function handleCommand(
  command: string,
  conversation: Conversation,
  historyManager: HistoryManager,
  toolExecutor: ToolExecutor,
): Promise<string | void> {
  const cmd = command.toLowerCase().trim();

  switch (cmd) {
    case "/help":
      console.log(cyan("\n📖 Available Commands:\n"));
      console.log(`  ${bold("/help")}    - Show this help message`);
      console.log(`  ${bold("/tools")}   - List available MCP tools`);
      console.log(`  ${bold("/save")}    - Save conversation`);
      console.log(`  ${bold("/export")}  - Export conversation to markdown`);
      console.log(`  ${bold("/clear")}   - Clear conversation history`);
      console.log(`  ${bold("/exit")}    - Exit chat\n`);
      break;

    case "/tools":
      toolExecutor.printAvailableTools();
      break;

    case "/save":
      await historyManager.saveConversation(conversation);
      console.log(green(`✅ Conversation saved (ID: ${conversation.id})\n`));
      break;

    case "/export":
      const markdown = await historyManager.exportToMarkdown(conversation.id);
      const filename = `conversation-${conversation.id}.md`;
      await Deno.writeTextFile(filename, markdown);
      console.log(green(`✅ Exported to: ${bold(filename)}\n`));
      break;

    case "/clear":
      conversation.messages = [];
      console.log(yellow("⚠️  Conversation history cleared\n"));
      break;

    case "/exit":
      return "exit";

    default:
      console.log(yellow(`Unknown command: ${command}\n`));
      console.log("Type /help for available commands\n");
  }
}
