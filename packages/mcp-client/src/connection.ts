import { EventEmitter } from 'events';
import { BaseTransport } from './transports/base.js';
import { StreamableHttpTransport } from './transports/streamable-http.js';
import { StdioTransport } from './transports/stdio.js';
import { SseTransport } from './transports/sse.js';
import type {
  McpConnectionConfig,
  McpServerInfo,
  McpTool,
  McpResource,
  McpPrompt,
  McpToolResult,
  McpResourceContent,
  McpListResponse,
  McpClientEvents,
} from './types.js';

export class McpConnection extends EventEmitter {
  private transport: BaseTransport;
  private serverInfo?: McpServerInfo;
  private tools: Map<string, McpTool> = new Map();
  private resources: Map<string, McpResource> = new Map();
  private prompts: Map<string, McpPrompt> = new Map();

  constructor(config: McpConnectionConfig) {
    super();
    
    switch (config.transport) {
      case 'streamable-http':
        this.transport = new StreamableHttpTransport(config);
        break;
      case 'stdio':
        this.transport = new StdioTransport(config);
        break;
      case 'sse':
        this.transport = new SseTransport(config);
        break;
      default:
        throw new Error(`Unsupported transport: ${config.transport}`);
    }

    this.setupEventHandlers();
  }

  private setupEventHandlers(): void {
    this.transport.on('connected', async (info: McpServerInfo) => {
      this.serverInfo = info;
      await this.discoverCapabilities();
      this.emit('connected', info);
    });

    this.transport.on('disconnected', (reason?: string) => {
      this.emit('disconnected', reason);
    });

    this.transport.on('error', (error: any) => {
      this.emit('error', error);
    });

    this.transport.on('notification', (method: string, params: any) => {
      this.emit('notification', method, params);
    });

    this.transport.on('progress', (token: string, progress: any) => {
      this.emit('progress', token, progress);
    });
  }

  async connect(): Promise<void> {
    await this.transport.connect();
  }

  async disconnect(): Promise<void> {
    await this.transport.disconnect();
  }

  private async discoverCapabilities(): Promise<void> {
    if (this.serverInfo?.capabilities?.tools) {
      const toolsResponse = await this.listTools();
      for (const tool of toolsResponse.items) {
        this.tools.set(tool.name, tool);
      }
    }

    if (this.serverInfo?.capabilities?.resources) {
      const resourcesResponse = await this.listResources();
      for (const resource of resourcesResponse.items) {
        this.resources.set(resource.uri, resource);
      }
    }

    if (this.serverInfo?.capabilities?.prompts) {
      const promptsResponse = await this.listPrompts();
      for (const prompt of promptsResponse.items) {
        this.prompts.set(prompt.name, prompt);
      }
    }
  }

  async listTools(cursor?: string): Promise<McpListResponse<McpTool>> {
    return this.transport.sendRequest('tools/list', { cursor });
  }

  async callTool(name: string, args: any): Promise<McpToolResult> {
    const tool = this.tools.get(name);
    if (!tool) {
      throw new Error(`Tool not found: ${name}`);
    }

    return this.transport.sendRequest('tools/call', {
      name,
      arguments: args,
    });
  }

  async listResources(cursor?: string): Promise<McpListResponse<McpResource>> {
    return this.transport.sendRequest('resources/list', { cursor });
  }

  async readResource(uri: string): Promise<McpResourceContent> {
    return this.transport.sendRequest('resources/read', { uri });
  }

  async listPrompts(cursor?: string): Promise<McpListResponse<McpPrompt>> {
    return this.transport.sendRequest('prompts/list', { cursor });
  }

  async getPrompt(name: string, args?: Record<string, any>): Promise<{
    messages: Array<{
      role: 'user' | 'assistant' | 'system';
      content: {
        type: string;
        text?: string;
      };
    }>;
  }> {
    return this.transport.sendRequest('prompts/get', {
      name,
      arguments: args,
    });
  }

  async setLoggingLevel(level: 'debug' | 'info' | 'warning' | 'error'): Promise<void> {
    if (!this.serverInfo?.capabilities?.logging) {
      throw new Error('Server does not support logging');
    }

    return this.transport.sendRequest('logging/setLevel', { level });
  }

  getServerInfo(): McpServerInfo | undefined {
    return this.serverInfo;
  }

  getTools(): McpTool[] {
    return Array.from(this.tools.values());
  }

  getTool(name: string): McpTool | undefined {
    return this.tools.get(name);
  }

  getResources(): McpResource[] {
    return Array.from(this.resources.values());
  }

  getResource(uri: string): McpResource | undefined {
    return this.resources.get(uri);
  }

  getPrompts(): McpPrompt[] {
    return Array.from(this.prompts.values());
  }

  getPromptInfo(name: string): McpPrompt | undefined {
    return this.prompts.get(name);
  }

  isConnected(): boolean {
    return this.transport.connected;
  }

  on<K extends keyof McpClientEvents>(
    event: K,
    listener: McpClientEvents[K]
  ): this {
    return super.on(event, listener);
  }

  off<K extends keyof McpClientEvents>(
    event: K,
    listener: McpClientEvents[K]
  ): this {
    return super.off(event, listener);
  }
}