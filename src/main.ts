#!/usr/bin/env -S deno run --allow-net --allow-read --allow-write --allow-env --allow-run

import { Command } from "@cliffy/command";
import { bold, cyan } from "@std/fmt/colors";
import { chatCommand } from "./commands/chat.ts";
import { modelsCommand } from "./commands/models.ts";
import { mcpCommand } from "./commands/mcp.ts";
import { configCommand } from "./commands/config.ts";

const VERSION = "0.1.0";

await new Command()
  .name("ollama-cli")
  .version(VERSION)
  .description(
    bold(cyan("Interactive CLI for Ollama with MCP server integration")),
  )
  .meta("Author", "Your Name")
  .meta("Source", "https://github.com/yourusername/ollama-cli")
  .action(function () {
    this.showHelp();
  })
  .command("chat", chatCommand)
  .command("models", modelsCommand)
  .command("mcp", mcpCommand)
  .command("config", configCommand)
  .parse(Deno.args);
