import { create } from 'zustand';
import { McpConnection, type McpConnectionConfig, type McpServerInfo, type McpTool, type McpResource, type McpPrompt } from '@mcp-gen-ui/mcp-client';

interface McpStore {
  connection: McpConnection | null;
  serverInfo: McpServerInfo | null;
  tools: McpTool[];
  resources: McpResource[];
  prompts: McpPrompt[];
  isConnected: boolean;
  isConnecting: boolean;
  error: string | null;
  
  connect: (config: McpConnectionConfig) => Promise<void>;
  disconnect: () => Promise<void>;
  callTool: (name: string, args: any) => Promise<any>;
  readResource: (uri: string) => Promise<any>;
  getPrompt: (name: string, args?: any) => Promise<any>;
}

export const useMcpStore = create<McpStore>((set, get) => ({
  connection: null,
  serverInfo: null,
  tools: [],
  resources: [],
  prompts: [],
  isConnected: false,
  isConnecting: false,
  error: null,

  connect: async (config) => {
    const state = get();
    
    if (state.connection && state.isConnected) {
      await state.disconnect();
    }

    set({ isConnecting: true, error: null });

    try {
      const connection = new McpConnection(config);
      
      connection.on('connected', (info) => {
        set({
          serverInfo: info,
          tools: connection.getTools(),
          resources: connection.getResources(),
          prompts: connection.getPrompts(),
          isConnected: true,
          isConnecting: false,
        });
      });

      connection.on('disconnected', () => {
        set({
          serverInfo: null,
          tools: [],
          resources: [],
          prompts: [],
          isConnected: false,
        });
      });

      connection.on('error', (error) => {
        set({ error: error.message });
      });

      await connection.connect();
      set({ connection });
    } catch (error: any) {
      set({
        error: error.message || 'Failed to connect',
        isConnecting: false,
      });
      throw error;
    }
  },

  disconnect: async () => {
    const { connection } = get();
    if (connection) {
      await connection.disconnect();
      set({
        connection: null,
        serverInfo: null,
        tools: [],
        resources: [],
        prompts: [],
        isConnected: false,
      });
    }
  },

  callTool: async (name, args) => {
    const { connection } = get();
    if (!connection) {
      throw new Error('Not connected');
    }
    return connection.callTool(name, args);
  },

  readResource: async (uri) => {
    const { connection } = get();
    if (!connection) {
      throw new Error('Not connected');
    }
    return connection.readResource(uri);
  },

  getPrompt: async (name, args) => {
    const { connection } = get();
    if (!connection) {
      throw new Error('Not connected');
    }
    return connection.getPrompt(name, args);
  },
}));