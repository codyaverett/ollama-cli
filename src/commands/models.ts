import { Command } from "@cliffy/command";
import { Select, Input, Confirm } from "@cliffy/prompt";
import { Table } from "@cliffy/table";
import { bold, cyan, green, red, yellow } from "@std/fmt/colors";
import { OllamaClient } from "../lib/ollama.ts";
import { getConfig } from "../lib/config.ts";

export const modelsCommand = new Command()
  .name("models")
  .description("Manage Ollama models")
  .action(async () => {
    const config = await getConfig();
    const client = new OllamaClient(config.getOllamaBaseUrl());

    // Check if Ollama is running
    if (!await client.checkHealth()) {
      console.error(red("❌ Cannot connect to Ollama. Is it running?"));
      console.log(yellow(`Expected URL: ${config.getOllamaBaseUrl()}`));
      Deno.exit(1);
    }

    const action = await Select.prompt({
      message: "What would you like to do?",
      options: [
        { name: "List models", value: "list" },
        { name: "Select default model", value: "select" },
        { name: "Pull a new model", value: "pull" },
      ],
    });

    switch (action) {
      case "list":
        await listModels(client, config);
        break;
      case "select":
        await selectModel(client, config);
        break;
      case "pull":
        await pullModel(client);
        break;
    }
  });

async function listModels(client: OllamaClient, config: any): Promise<void> {
  console.log(cyan("\n📦 Available Models:\n"));

  const models = await client.listModels();
  const selectedModel = config.getSelectedModel();

  if (models.length === 0) {
    console.log(yellow("No models found. Use 'pull' to download a model."));
    return;
  }

  const table = new Table()
    .header(["", "Name", "Size", "Modified"])
    .body(
      models.map((model) => [
        model.name === selectedModel ? green("✓") : "",
        model.name === selectedModel ? bold(green(model.name)) : model.name,
        formatBytes(model.size),
        new Date(model.modified_at).toLocaleDateString(),
      ]),
    );

  table.render();

  if (selectedModel) {
    console.log(cyan(`\nCurrent default: ${bold(selectedModel)}`));
  } else {
    console.log(yellow("\nNo default model selected"));
  }
}

async function selectModel(client: OllamaClient, config: any): Promise<void> {
  const models = await client.listModels();

  if (models.length === 0) {
    console.log(yellow("No models available. Pull a model first."));
    return;
  }

  const selected = await Select.prompt({
    message: "Select default model:",
    options: models.map((m) => ({
      name: `${m.name} (${formatBytes(m.size)})`,
      value: m.name,
    })),
  });

  await config.setSelectedModel(selected);
  console.log(green(`✅ Default model set to: ${bold(selected)}`));
}

async function pullModel(client: OllamaClient): Promise<void> {
  const modelName = await Input.prompt({
    message: "Enter model name to pull (e.g., llama2, mistral):",
  });

  const confirm = await Confirm.prompt({
    message: `Pull model '${modelName}'?`,
    default: true,
  });

  if (!confirm) {
    return;
  }

  console.log(cyan(`\n📥 Pulling model: ${bold(modelName)}`));
  console.log(yellow("This may take a while...\n"));

  try {
    await client.pullModel(modelName, (progress) => {
      Deno.stdout.writeSync(new TextEncoder().encode(`\r${progress}     `));
    });
    console.log(green(`\n✅ Model '${modelName}' pulled successfully!`));
  } catch (error) {
    console.error(red(`\n❌ Failed to pull model: ${error.message}`));
  }
}

function formatBytes(bytes: number): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${(bytes / Math.pow(k, i)).toFixed(1)} ${sizes[i]}`;
}
