import { z } from 'zod';

export type TransportType = 'streamable-http' | 'sse' | 'stdio';

export interface McpConnectionConfig {
  transport: TransportType;
  url?: string;
  command?: string;
  args?: string[];
  headers?: Record<string, string>;
  retryConfig?: {
    maxRetries: number;
    initialDelay: number;
    maxDelay: number;
  };
}

export interface McpTool {
  name: string;
  description?: string;
  inputSchema: Record<string, any>;
}

export interface McpResource {
  uri: string;
  name: string;
  description?: string;
  mimeType?: string;
}

export interface McpPrompt {
  name: string;
  description?: string;
  arguments?: Array<{
    name: string;
    description?: string;
    required?: boolean;
  }>;
}

export interface McpServerInfo {
  name: string;
  version: string;
  protocolVersion: string;
  capabilities?: {
    tools?: boolean;
    resources?: boolean;
    prompts?: boolean;
    logging?: boolean;
  };
}

export interface McpToolResult {
  content: Array<{
    type: string;
    text?: string;
    data?: any;
  }>;
  isError?: boolean;
}

export interface McpResourceContent {
  uri: string;
  mimeType?: string;
  text?: string;
  blob?: string;
}

export interface McpListResponse<T> {
  items: T[];
  nextCursor?: string;
}

export const McpErrorSchema = z.object({
  code: z.number(),
  message: z.string(),
  data: z.any().optional(),
});

export type McpError = z.infer<typeof McpErrorSchema>;

export interface McpClientEvents {
  connected: (info: McpServerInfo) => void;
  disconnected: (reason?: string) => void;
  error: (error: McpError) => void;
  notification: (method: string, params: any) => void;
  progress: (token: string, progress: any) => void;
}