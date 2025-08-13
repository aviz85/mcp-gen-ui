import { BaseTransport } from './base.js';
import type { McpConnectionConfig } from '../types.js';

export class SseTransport extends BaseTransport {
  private eventSource?: EventSource;
  private sessionId?: string;

  constructor(config: McpConnectionConfig) {
    super(config);
    if (!config.url) {
      throw new Error('URL is required for SSE transport');
    }
  }

  async connect(): Promise<void> {
    if (this.isConnected) {
      return;
    }

    return new Promise((resolve, reject) => {
      const url = new URL(this.config.url!);
      url.pathname = '/mcp/v1/sse';
      
      // Add auth headers as query params for EventSource
      if (this.config.headers?.['Authorization']) {
        url.searchParams.set('auth', this.config.headers['Authorization']);
      }

      this.eventSource = new EventSource(url.toString());

      this.eventSource.onopen = () => {
        // Send initialize request
        this.sendRequest('initialize', {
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
        }).then((response) => {
          this.isConnected = true;
          this.emit('connected', response);
          resolve();
        }).catch(reject);
      };

      this.eventSource.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          this.handleMessage(data);
        } catch (error) {
          console.error('Failed to parse SSE message:', error);
        }
      };

      this.eventSource.onerror = (error) => {
        this.emit('error', this.handleError(error));
        if (this.eventSource?.readyState === EventSource.CLOSED) {
          this.disconnect();
          reject(new Error('SSE connection closed'));
        }
      };

      // Custom event for session establishment
      this.eventSource.addEventListener('session', (event: any) => {
        const data = JSON.parse(event.data);
        this.sessionId = data.sessionId;
      });

      // Custom event for responses
      this.eventSource.addEventListener('response', (event: any) => {
        const data = JSON.parse(event.data);
        this.handleMessage(data);
      });

      // Custom event for progress
      this.eventSource.addEventListener('progress', (event: any) => {
        const data = JSON.parse(event.data);
        this.emit('progress', data.token, data.progress);
      });
    });
  }

  async disconnect(): Promise<void> {
    if (!this.isConnected) {
      return;
    }

    if (this.eventSource) {
      this.eventSource.close();
      this.eventSource = undefined;
    }

    this.sessionId = undefined;
    this.isConnected = false;
    this.emit('disconnected');
  }

  async sendRequest(method: string, params?: any): Promise<any> {
    if (!this.isConnected && method !== 'initialize') {
      throw new Error('Not connected');
    }

    const correlationId = this.generateCorrelationId();
    const url = new URL(this.config.url!);
    url.pathname = '/mcp/v1/request';

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'X-Correlation-ID': correlationId,
      ...this.config.headers,
    };

    if (this.sessionId) {
      headers['X-Session-ID'] = this.sessionId;
    }

    const body = JSON.stringify({
      jsonrpc: '2.0',
      id: correlationId,
      method,
      params: params || {},
    });

    return new Promise((resolve, reject) => {
      this.correlationMap.set(correlationId, {
        resolve,
        reject,
        timestamp: Date.now(),
      });

      this.withRetry(async () => {
        const response = await fetch(url.toString(), {
          method: 'POST',
          headers,
          body,
        });

        if (!response.ok) {
          const handler = this.correlationMap.get(correlationId);
          if (handler) {
            this.correlationMap.delete(correlationId);
            handler.reject(new Error(`HTTP ${response.status}: ${response.statusText}`));
          }
        }
      }).catch(reject);
    });
  }

  private handleMessage(message: any): void {
    if (message.id && this.correlationMap.has(message.id)) {
      const handler = this.correlationMap.get(message.id)!;
      this.correlationMap.delete(message.id);
      
      if (message.error) {
        handler.reject(message.error);
      } else {
        handler.resolve(message.result);
      }
    } else if (message.method) {
      // Handle notifications
      this.emit('notification', message.method, message.params);
    }
  }
}