import { Command } from "@cliffy/command";
import { Confirm, Input, Select } from "@cliffy/prompt";
import { Table } from "@cliffy/table";
import { bold, cyan, green, red, yellow } from "@std/fmt/colors";
import { getConfig } from "../lib/config.ts";
import type { MCPServerConfig } from "../types.ts";

export const mcpCommand = new Command()
  .name("mcp")
  .description("Manage MCP servers")
  .action(async () => {
    const action = await Select.prompt({
      message: "What would you like to do?",
      options: [
        { name: "List servers", value: "list" },
        { name: "Add server", value: "add" },
        { name: "Remove server", value: "remove" },
        { name: "Enable/Disable server", value: "toggle" },
        { name: "Test server", value: "test" },
      ],
    });

    switch (action) {
      case "list":
        await listServers();
        break;
      case "add":
        await addServer();
        break;
      case "remove":
        await removeServer();
        break;
      case "toggle":
        await toggleServer();
        break;
      case "test":
        await testServer();
        break;
    }
  });

async function listServers(): Promise<void> {
  const config = await getConfig();
  const servers = config.getMCPServers();

  console.log(cyan("\n🔌 MCP Servers:\n"));

  if (Object.keys(servers).length === 0) {
    console.log(yellow("No MCP servers configured."));
    console.log(
      "\nAdd a server with the 'add' command or edit the config file at:",
    );
    console.log(cyan(config.getConfigPath()));
    return;
  }

  const table = new Table()
    .header(["Status", "Name", "Command", "Args"])
    .body(
      Object.entries(servers).map(([name, server]) => [
        server.disabled ? red("disabled") : green("enabled"),
        bold(name),
        server.command,
        server.args?.join(" ") || "",
      ]),
    );

  table.render();
}

async function addServer(): Promise<void> {
  const config = await getConfig();

  console.log(cyan("\n➕ Add MCP Server\n"));

  const name = await Input.prompt({
    message: "Server name:",
    validate: (value) => {
      if (!value) return "Name is required";
      if (config.getMCPServer(value)) {
        return "Server with this name already exists";
      }
      return true;
    },
  });

  const command = await Input.prompt({
    message: "Command:",
    hint: "e.g., npx, node, python, etc.",
  });

  const argsInput = await Input.prompt({
    message: "Arguments (space-separated):",
    hint: "e.g., -m mcp_server_sqlite",
  });

  const args = argsInput.trim() ? argsInput.split(/\s+/) : [];

  const envInput = await Input.prompt({
    message: "Environment variables (KEY=VALUE, comma-separated):",
    hint: "Optional, e.g., API_KEY=abc,DEBUG=true",
  });

  const env: Record<string, string> = {};
  if (envInput.trim()) {
    for (const pair of envInput.split(",")) {
      const [key, value] = pair.split("=");
      if (key && value) {
        env[key.trim()] = value.trim();
      }
    }
  }

  const serverConfig: MCPServerConfig = {
    command,
    args,
    ...(Object.keys(env).length > 0 && { env }),
  };

  await config.addMCPServer(name, serverConfig);
  console.log(green(`\n✅ Server '${bold(name)}' added successfully!`));
}

async function removeServer(): Promise<void> {
  const config = await getConfig();
  const servers = config.getMCPServers();

  if (Object.keys(servers).length === 0) {
    console.log(yellow("No servers to remove."));
    return;
  }

  const name = await Select.prompt({
    message: "Select server to remove:",
    options: Object.keys(servers),
  });

  const confirm = await Confirm.prompt({
    message: `Remove server '${name}'?`,
    default: false,
  });

  if (confirm) {
    await config.removeMCPServer(name);
    console.log(green(`✅ Server '${bold(name)}' removed.`));
  }
}

async function toggleServer(): Promise<void> {
  const config = await getConfig();
  const servers = config.getMCPServers();

  if (Object.keys(servers).length === 0) {
    console.log(yellow("No servers configured."));
    return;
  }

  const name = await Select.prompt({
    message: "Select server:",
    options: Object.keys(servers),
  });

  const server = config.getMCPServer(name);
  if (!server) return;

  if (server.disabled) {
    await config.enableMCPServer(name);
    console.log(green(`✅ Server '${bold(name)}' enabled.`));
  } else {
    await config.disableMCPServer(name);
    console.log(yellow(`⚠️  Server '${bold(name)}' disabled.`));
  }
}

async function testServer(): Promise<void> {
  const config = await getConfig();
  const servers = config.getMCPServers();

  if (Object.keys(servers).length === 0) {
    console.log(yellow("No servers configured."));
    return;
  }

  const name = await Select.prompt({
    message: "Select server to test:",
    options: Object.keys(servers),
  });

  const server = config.getMCPServer(name);
  if (!server) return;

  console.log(cyan(`\n🧪 Testing connection to '${bold(name)}'...\n`));

  try {
    const { MCPManager } = await import("../lib/mcp_manager.ts");
    const manager = new MCPManager();
    await manager.connectServer(name, server);

    const tools = manager.getServerTools(name);
    console.log(green(`✅ Connected successfully!`));
    console.log(cyan(`\nAvailable tools (${tools.length}):`));

    for (const tool of tools) {
      console.log(`  • ${green(tool.name)}: ${tool.description || "No description"}`);
    }

    await manager.disconnectServer(name);
  } catch (error) {
    console.error(red(`❌ Connection failed: ${error.message}`));
  }
}
