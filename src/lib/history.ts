import { ensureDir, exists } from "@std/fs";
import { join } from "@std/path";
import type { Conversation, ConversationSummary, OllamaMessage } from "../types.ts";

export class HistoryManager {
  constructor(private historyPath: string) {}

  async init(): Promise<void> {
    await ensureDir(this.historyPath);
  }

  private getConversationPath(id: string): string {
    return join(this.historyPath, `${id}.json`);
  }

  async saveConversation(conversation: Conversation): Promise<void> {
    const path = this.getConversationPath(conversation.id);
    conversation.updatedAt = new Date().toISOString();
    await Deno.writeTextFile(path, JSON.stringify(conversation, null, 2));
  }

  async loadConversation(id: string): Promise<Conversation | null> {
    const path = this.getConversationPath(id);
    if (!await exists(path)) {
      return null;
    }

    try {
      const content = await Deno.readTextFile(path);
      return JSON.parse(content) as Conversation;
    } catch (error) {
      console.error(`Failed to load conversation ${id}: ${error.message}`);
      return null;
    }
  }

  async listConversations(): Promise<ConversationSummary[]> {
    const summaries: ConversationSummary[] = [];

    try {
      for await (const entry of Deno.readDir(this.historyPath)) {
        if (entry.isFile && entry.name.endsWith(".json")) {
          const id = entry.name.replace(".json", "");
          const conversation = await this.loadConversation(id);

          if (conversation) {
            const lastMessage = conversation.messages.length > 0
              ? conversation.messages[conversation.messages.length - 1].content
              : "";

            summaries.push({
              id: conversation.id,
              title: conversation.title,
              model: conversation.model,
              messageCount: conversation.messages.length,
              lastMessage: lastMessage.substring(0, 100),
              updatedAt: conversation.updatedAt,
            });
          }
        }
      }
    } catch (error) {
      console.error(`Failed to list conversations: ${error.message}`);
    }

    // Sort by updated date (most recent first)
    summaries.sort((a, b) =>
      new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    );

    return summaries;
  }

  async deleteConversation(id: string): Promise<void> {
    const path = this.getConversationPath(id);
    if (await exists(path)) {
      await Deno.remove(path);
    }
  }

  async createConversation(model: string, title?: string): Promise<Conversation> {
    const id = crypto.randomUUID();
    const now = new Date().toISOString();

    const conversation: Conversation = {
      id,
      title: title || `Conversation ${new Date().toLocaleString()}`,
      model,
      messages: [],
      createdAt: now,
      updatedAt: now,
    };

    await this.saveConversation(conversation);
    return conversation;
  }

  async addMessage(
    conversationId: string,
    message: OllamaMessage,
  ): Promise<void> {
    const conversation = await this.loadConversation(conversationId);
    if (!conversation) {
      throw new Error(`Conversation ${conversationId} not found`);
    }

    conversation.messages.push(message);
    await this.saveConversation(conversation);
  }

  async exportToMarkdown(conversationId: string): Promise<string> {
    const conversation = await this.loadConversation(conversationId);
    if (!conversation) {
      throw new Error(`Conversation ${conversationId} not found`);
    }

    let markdown = `# ${conversation.title}\n\n`;
    markdown += `**Model:** ${conversation.model}\n`;
    markdown += `**Created:** ${new Date(conversation.createdAt).toLocaleString()}\n`;
    markdown += `**Updated:** ${new Date(conversation.updatedAt).toLocaleString()}\n\n`;
    markdown += `---\n\n`;

    for (const message of conversation.messages) {
      const role = message.role.charAt(0).toUpperCase() + message.role.slice(1);
      markdown += `## ${role}\n\n`;
      markdown += `${message.content}\n\n`;

      if (message.tool_calls && message.tool_calls.length > 0) {
        markdown += `**Tool Calls:**\n\n`;
        for (const toolCall of message.tool_calls) {
          markdown += `- \`${toolCall.function.name}\`: ${toolCall.function.arguments}\n`;
        }
        markdown += `\n`;
      }
    }

    return markdown;
  }
}
