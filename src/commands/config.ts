import { Command } from "@cliffy/command";
import { Input, Select } from "@cliffy/prompt";
import { bold, cyan, green, yellow } from "@std/fmt/colors";
import { getConfig } from "../lib/config.ts";

export const configCommand = new Command()
  .name("config")
  .description("View and edit configuration")
  .action(async () => {
    const action = await Select.prompt({
      message: "What would you like to do?",
      options: [
        { name: "View configuration", value: "view" },
        { name: "Edit Ollama URL", value: "url" },
        { name: "Open config file", value: "open" },
      ],
    });

    switch (action) {
      case "view":
        await viewConfig();
        break;
      case "url":
        await editOllamaUrl();
        break;
      case "open":
        await openConfigFile();
        break;
    }
  });

async function viewConfig(): Promise<void> {
  const config = await getConfig();
  const appConfig = config.get();

  console.log(cyan("\n⚙️  Configuration:\n"));
  console.log(`${bold("Ollama Base URL:")} ${appConfig.ollamaBaseUrl}`);
  console.log(
    `${bold("Selected Model:")} ${appConfig.selectedModel || yellow("(not set)")}`,
  );
  console.log(`${bold("History Path:")} ${appConfig.historyPath}`);
  console.log(`${bold("Max History Size:")} ${appConfig.maxHistorySize}`);

  const mcpServers = Object.keys(appConfig.mcpServers);
  console.log(`\n${bold("MCP Servers:")} ${mcpServers.length} configured`);

  if (mcpServers.length > 0) {
    for (const name of mcpServers) {
      const server = appConfig.mcpServers[name];
      const status = server.disabled ? yellow("disabled") : green("enabled");
      console.log(`  • ${bold(name)} [${status}]`);
    }
  }

  console.log(cyan(`\nConfig file: ${config.getConfigPath()}`));
}

async function editOllamaUrl(): Promise<void> {
  const config = await getConfig();
  const currentUrl = config.getOllamaBaseUrl();

  console.log(cyan(`\nCurrent URL: ${currentUrl}\n`));

  const newUrl = await Input.prompt({
    message: "Enter new Ollama base URL:",
    default: currentUrl,
    validate: (value) => {
      try {
        new URL(value);
        return true;
      } catch {
        return "Invalid URL format";
      }
    },
  });

  if (newUrl !== currentUrl) {
    await config.setOllamaBaseUrl(newUrl);
    console.log(green(`\n✅ Ollama URL updated to: ${bold(newUrl)}`));
  }
}

async function openConfigFile(): Promise<void> {
  const config = await getConfig();
  const path = config.getConfigPath();

  console.log(cyan(`\nConfig file location:`));
  console.log(bold(path));

  console.log(yellow(`\nOpening with default editor...`));

  try {
    // Try common editors
    const editors = ["code", "vim", "nano", "vi"];

    for (const editor of editors) {
      try {
        const command = new Deno.Command(editor, {
          args: [path],
          stdin: "inherit",
          stdout: "inherit",
          stderr: "inherit",
        });

        const process = command.spawn();
        const status = await process.status;

        if (status.success) {
          console.log(green("\n✅ Config file saved."));
          return;
        }
      } catch {
        // Try next editor
        continue;
      }
    }

    console.log(
      yellow("\nCould not open editor automatically. Please edit manually:"),
    );
    console.log(bold(path));
  } catch (error) {
    console.log(yellow(`\nPlease edit the config file manually:`));
    console.log(bold(path));
  }
}
