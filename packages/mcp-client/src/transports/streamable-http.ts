import { BaseTransport } from './base.js';
import type { McpConnectionConfig } from '../types.js';

export class StreamableHttpTransport extends BaseTransport {
  private abortController?: AbortController;

  constructor(config: McpConnectionConfig) {
    super(config);
    if (!config.url) {
      throw new Error('URL is required for streamable-http transport');
    }
  }

  async connect(): Promise<void> {
    if (this.isConnected) {
      return;
    }

    try {
      const response = await this.sendRequest('initialize', {
        protocolVersion: '2024-11-05',
        capabilities: {
          tools: true,
          resources: true,
          prompts: true,
        },
        clientInfo: {
          name: 'mcp-gen-ui',
          version: '0.1.0',
        },
      });

      this.isConnected = true;
      this.emit('connected', response);
    } catch (error) {
      this.emit('error', this.handleError(error));
      throw error;
    }
  }

  async disconnect(): Promise<void> {
    if (!this.isConnected) {
      return;
    }

    if (this.abortController) {
      this.abortController.abort();
      this.abortController = undefined;
    }

    this.isConnected = false;
    this.emit('disconnected');
  }

  async sendRequest(method: string, params?: any): Promise<any> {
    const correlationId = this.generateCorrelationId();
    const url = new URL(this.config.url!);
    
    if (method.includes('/')) {
      url.pathname = `/mcp/v1/${method}`;
    } else {
      url.pathname = '/mcp/v1';
    }

    const headers = {
      'Content-Type': 'application/json',
      'X-Correlation-ID': correlationId,
      ...this.config.headers,
    };

    const body = JSON.stringify({
      jsonrpc: '2.0',
      id: correlationId,
      method,
      params: params || {},
    });

    return this.withRetry(async () => {
      this.abortController = new AbortController();
      
      const response = await fetch(url.toString(), {
        method: 'POST',
        headers,
        body,
        signal: this.abortController.signal,
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const contentType = response.headers.get('content-type');
      
      if (contentType?.includes('text/event-stream')) {
        return this.handleStreamResponse(response, correlationId);
      } else {
        const data = await response.json();
        
        if (data.error) {
          throw data.error;
        }
        
        return data.result;
      }
    });
  }

  private async handleStreamResponse(response: Response, correlationId: string): Promise<any> {
    const reader = response.body?.getReader();
    const decoder = new TextDecoder();
    const chunks: any[] = [];
    
    if (!reader) {
      throw new Error('No response body');
    }

    try {
      while (true) {
        const { done, value } = await reader.read();
        
        if (done) {
          break;
        }

        const text = decoder.decode(value, { stream: true });
        const lines = text.split('\\n');
        
        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const data = JSON.parse(line.slice(6));
            
            if (data.type === 'progress') {
              this.emit('progress', correlationId, data);
            } else if (data.type === 'chunk') {
              chunks.push(data.content);
            } else if (data.type === 'error') {
              throw data.error;
            } else if (data.type === 'complete') {
              return data.result || chunks;
            }
          }
        }
      }
      
      return chunks;
    } finally {
      reader.releaseLock();
    }
  }
}