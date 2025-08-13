import { spawn, ChildProcess } from 'child_process';
import { BaseTransport } from './base.js';
import type { McpConnectionConfig } from '../types.js';

export class StdioTransport extends BaseTransport {
  private process?: ChildProcess;
  private buffer = '';

  constructor(config: McpConnectionConfig) {
    super(config);
    if (!config.command) {
      throw new Error('Command is required for stdio transport');
    }
  }

  async connect(): Promise<void> {
    if (this.isConnected) {
      return;
    }

    return new Promise((resolve, reject) => {
      this.process = spawn(this.config.command!, this.config.args || [], {
        stdio: ['pipe', 'pipe', 'pipe'],
        env: {
          ...process.env,
          MCP_MODE: 'stdio',
        },
      });

      this.process.stdout?.on('data', (data) => {
        this.buffer += data.toString();
        this.processBuffer();
      });

      this.process.stderr?.on('data', (data) => {
        console.error('MCP Server Error:', data.toString());
      });

      this.process.on('error', (error) => {
        this.emit('error', this.handleError(error));
        reject(error);
      });

      this.process.on('exit', (code) => {
        this.isConnected = false;
        this.emit('disconnected', `Process exited with code ${code}`);
      });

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
    });
  }

  async disconnect(): Promise<void> {
    if (!this.isConnected) {
      return;
    }

    if (this.process) {
      this.process.kill();
      this.process = undefined;
    }

    this.isConnected = false;
    this.emit('disconnected');
  }

  async sendRequest(method: string, params?: any): Promise<any> {
    if (!this.process || !this.process.stdin) {
      throw new Error('Not connected');
    }

    const correlationId = this.generateCorrelationId();
    
    return new Promise((resolve, reject) => {
      this.correlationMap.set(correlationId, {
        resolve,
        reject,
        timestamp: Date.now(),
      });

      const message = JSON.stringify({
        jsonrpc: '2.0',
        id: correlationId,
        method,
        params: params || {},
      });

      this.process!.stdin!.write(message + '\\n');
    });
  }

  private processBuffer(): void {
    const lines = this.buffer.split('\\n');
    this.buffer = lines.pop() || '';

    for (const line of lines) {
      if (line.trim()) {
        try {
          const message = JSON.parse(line);
          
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
        } catch (error) {
          console.error('Failed to parse message:', line, error);
        }
      }
    }
  }
}