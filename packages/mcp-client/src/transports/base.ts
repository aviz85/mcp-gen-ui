import { EventEmitter } from 'events';
import { v4 as uuidv4 } from 'uuid';
import { backOff } from 'exponential-backoff';
import type { McpConnectionConfig, McpError } from '../types.js';

export abstract class BaseTransport extends EventEmitter {
  protected config: McpConnectionConfig;
  protected isConnected = false;
  protected correlationMap = new Map<string, {
    resolve: (value: any) => void;
    reject: (error: any) => void;
    timestamp: number;
  }>();

  constructor(config: McpConnectionConfig) {
    super();
    this.config = config;
    this.startCorrelationCleanup();
  }

  abstract connect(): Promise<void>;
  abstract disconnect(): Promise<void>;
  abstract sendRequest(method: string, params?: any): Promise<any>;

  protected generateCorrelationId(): string {
    return uuidv4();
  }

  protected async withRetry<T>(fn: () => Promise<T>): Promise<T> {
    const retryConfig = this.config.retryConfig || {
      maxRetries: 3,
      initialDelay: 1000,
      maxDelay: 10000,
    };

    return backOff(fn, {
      numOfAttempts: retryConfig.maxRetries,
      startingDelay: retryConfig.initialDelay,
      maxDelay: retryConfig.maxDelay,
      jitter: 'full',
    });
  }

  protected handleError(error: any): McpError {
    if (error && typeof error === 'object' && 'code' in error) {
      return error as McpError;
    }
    
    return {
      code: -32603,
      message: error?.message || 'Internal error',
      data: error,
    };
  }

  private startCorrelationCleanup(): void {
    setInterval(() => {
      const now = Date.now();
      const timeout = 60000; // 1 minute timeout
      
      for (const [id, handler] of this.correlationMap.entries()) {
        if (now - handler.timestamp > timeout) {
          handler.reject(new Error('Request timeout'));
          this.correlationMap.delete(id);
        }
      }
    }, 10000); // Clean up every 10 seconds
  }

  get connected(): boolean {
    return this.isConnected;
  }
}