import { ensureDir, exists } from "@std/fs";
import { join } from "@std/path";
import { parse } from "@std/jsonc";
import type { AppConfig, MCPServerConfig } from "../types.ts";

const CONFIG_DIR = join(Deno.env.get("HOME") || "~", ".ollama-cli");
const CONFIG_FILE = join(CONFIG_DIR, "config.json");

const DEFAULT_CONFIG: AppConfig = {
  ollamaBaseUrl: "http://localhost:11434",
  mcpServers: {},
  historyPath: join(CONFIG_DIR, "history"),
  maxHistorySize: 100,
};

export class ConfigManager {
  private config: AppConfig;

  constructor() {
    this.config = DEFAULT_CONFIG;
  }

  async init(): Promise<void> {
    await ensureDir(CONFIG_DIR);
    await ensureDir(DEFAULT_CONFIG.historyPath);

    if (await exists(CONFIG_FILE)) {
      await this.load();
    } else {
      await this.save();
    }
  }

  async load(): Promise<void> {
    try {
      const content = await Deno.readTextFile(CONFIG_FILE);
      this.config = { ...DEFAULT_CONFIG, ...parse(content) as AppConfig };
    } catch (error) {
      console.error(`Failed to load config: ${error.message}`);
      this.config = DEFAULT_CONFIG;
    }
  }

  async save(): Promise<void> {
    try {
      const content = JSON.stringify(this.config, null, 2);
      await Deno.writeTextFile(CONFIG_FILE, content);
    } catch (error) {
      console.error(`Failed to save config: ${error.message}`);
      throw error;
    }
  }

  get(): AppConfig {
    return { ...this.config };
  }

  getConfigPath(): string {
    return CONFIG_FILE;
  }

  getSelectedModel(): string | undefined {
    return this.config.selectedModel;
  }

  async setSelectedModel(model: string): Promise<void> {
    this.config.selectedModel = model;
    await this.save();
  }

  getOllamaBaseUrl(): string {
    return this.config.ollamaBaseUrl;
  }

  async setOllamaBaseUrl(url: string): Promise<void> {
    this.config.ollamaBaseUrl = url;
    await this.save();
  }

  getMCPServers(): Record<string, MCPServerConfig> {
    return { ...this.config.mcpServers };
  }

  getMCPServer(name: string): MCPServerConfig | undefined {
    return this.config.mcpServers[name];
  }

  async addMCPServer(name: string, config: MCPServerConfig): Promise<void> {
    this.config.mcpServers[name] = config;
    await this.save();
  }

  async removeMCPServer(name: string): Promise<void> {
    delete this.config.mcpServers[name];
    await this.save();
  }

  async enableMCPServer(name: string): Promise<void> {
    if (this.config.mcpServers[name]) {
      this.config.mcpServers[name].disabled = false;
      await this.save();
    }
  }

  async disableMCPServer(name: string): Promise<void> {
    if (this.config.mcpServers[name]) {
      this.config.mcpServers[name].disabled = true;
      await this.save();
    }
  }

  getHistoryPath(): string {
    return this.config.historyPath;
  }
}

// Singleton instance
let configManager: ConfigManager | null = null;

export async function getConfig(): Promise<ConfigManager> {
  if (!configManager) {
    configManager = new ConfigManager();
    await configManager.init();
  }
  return configManager;
}
