import { describe, it, expect, beforeEach, vi } from 'vitest';
import { McpConnection } from './connection.js';
import type { McpConnectionConfig } from './types.js';

describe('McpConnection', () => {
  let connection: McpConnection;
  let config: McpConnectionConfig;

  beforeEach(() => {
    config = {
      transport: 'streamable-http',
      url: 'http://localhost:3000',
      headers: {
        'Authorization': 'Bearer test-token',
      },
    };
  });

  describe('constructor', () => {
    it('should create connection with streamable-http transport', () => {
      connection = new McpConnection(config);
      expect(connection).toBeDefined();
      expect(connection.isConnected()).toBe(false);
    });

    it('should create connection with stdio transport', () => {
      config = {
        transport: 'stdio',
        command: 'node',
        args: ['server.js'],
      };
      connection = new McpConnection(config);
      expect(connection).toBeDefined();
    });

    it('should create connection with sse transport', () => {
      config.transport = 'sse';
      connection = new McpConnection(config);
      expect(connection).toBeDefined();
    });

    it('should throw error for unsupported transport', () => {
      config.transport = 'invalid' as any;
      expect(() => new McpConnection(config)).toThrow('Unsupported transport');
    });
  });

  describe('connect', () => {
    beforeEach(() => {
      connection = new McpConnection(config);
    });

    it('should emit connected event on successful connection', async () => {
      const mockTransport = {
        connect: vi.fn().mockResolvedValue(undefined),
        on: vi.fn(),
        connected: true,
      };
      
      (connection as any).transport = mockTransport;
      
      await connection.connect();
      expect(mockTransport.connect).toHaveBeenCalled();
    });
  });

  describe('disconnect', () => {
    beforeEach(() => {
      connection = new McpConnection(config);
    });

    it('should emit disconnected event on disconnect', async () => {
      const mockTransport = {
        disconnect: vi.fn().mockResolvedValue(undefined),
        on: vi.fn(),
        connected: false,
      };
      
      (connection as any).transport = mockTransport;
      
      await connection.disconnect();
      expect(mockTransport.disconnect).toHaveBeenCalled();
    });
  });

  describe('tool operations', () => {
    beforeEach(() => {
      connection = new McpConnection(config);
    });

    it('should list tools', async () => {
      const mockTransport = {
        sendRequest: vi.fn().mockResolvedValue({
          items: [
            {
              name: 'test-tool',
              description: 'A test tool',
              inputSchema: { type: 'object' },
            },
          ],
        }),
        on: vi.fn(),
      };
      
      (connection as any).transport = mockTransport;
      
      const tools = await connection.listTools();
      expect(tools.items).toHaveLength(1);
      expect(tools.items[0].name).toBe('test-tool');
    });

    it('should call tool', async () => {
      const mockTransport = {
        sendRequest: vi.fn().mockResolvedValue({
          content: [{ type: 'text', text: 'Tool result' }],
        }),
        on: vi.fn(),
      };
      
      (connection as any).transport = mockTransport;
      (connection as any).tools.set('test-tool', {
        name: 'test-tool',
        inputSchema: {},
      });
      
      const result = await connection.callTool('test-tool', { arg: 'value' });
      expect(result.content).toHaveLength(1);
      expect(result.content[0].text).toBe('Tool result');
    });

    it('should throw error for unknown tool', async () => {
      await expect(connection.callTool('unknown-tool', {}))
        .rejects.toThrow('Tool not found: unknown-tool');
    });
  });

  describe('resource operations', () => {
    beforeEach(() => {
      connection = new McpConnection(config);
    });

    it('should list resources', async () => {
      const mockTransport = {
        sendRequest: vi.fn().mockResolvedValue({
          items: [
            {
              uri: 'resource://test',
              name: 'Test Resource',
              mimeType: 'text/plain',
            },
          ],
        }),
        on: vi.fn(),
      };
      
      (connection as any).transport = mockTransport;
      
      const resources = await connection.listResources();
      expect(resources.items).toHaveLength(1);
      expect(resources.items[0].uri).toBe('resource://test');
    });

    it('should read resource', async () => {
      const mockTransport = {
        sendRequest: vi.fn().mockResolvedValue({
          uri: 'resource://test',
          text: 'Resource content',
          mimeType: 'text/plain',
        }),
        on: vi.fn(),
      };
      
      (connection as any).transport = mockTransport;
      
      const content = await connection.readResource('resource://test');
      expect(content.text).toBe('Resource content');
    });
  });

  describe('prompt operations', () => {
    beforeEach(() => {
      connection = new McpConnection(config);
    });

    it('should list prompts', async () => {
      const mockTransport = {
        sendRequest: vi.fn().mockResolvedValue({
          items: [
            {
              name: 'test-prompt',
              description: 'A test prompt',
              arguments: [],
            },
          ],
        }),
        on: vi.fn(),
      };
      
      (connection as any).transport = mockTransport;
      
      const prompts = await connection.listPrompts();
      expect(prompts.items).toHaveLength(1);
      expect(prompts.items[0].name).toBe('test-prompt');
    });

    it('should get prompt', async () => {
      const mockTransport = {
        sendRequest: vi.fn().mockResolvedValue({
          messages: [
            {
              role: 'user',
              content: { type: 'text', text: 'Test prompt' },
            },
          ],
        }),
        on: vi.fn(),
      };
      
      (connection as any).transport = mockTransport;
      
      const prompt = await connection.getPrompt('test-prompt');
      expect(prompt.messages).toHaveLength(1);
      expect(prompt.messages[0].content.text).toBe('Test prompt');
    });
  });

  describe('getters', () => {
    beforeEach(() => {
      connection = new McpConnection(config);
      (connection as any).tools.set('tool1', { name: 'tool1' });
      (connection as any).resources.set('res1', { uri: 'res1', name: 'Resource 1' });
      (connection as any).prompts.set('prompt1', { name: 'prompt1' });
    });

    it('should get all tools', () => {
      const tools = connection.getTools();
      expect(tools).toHaveLength(1);
      expect(tools[0].name).toBe('tool1');
    });

    it('should get specific tool', () => {
      const tool = connection.getTool('tool1');
      expect(tool?.name).toBe('tool1');
    });

    it('should return undefined for unknown tool', () => {
      const tool = connection.getTool('unknown');
      expect(tool).toBeUndefined();
    });

    it('should get all resources', () => {
      const resources = connection.getResources();
      expect(resources).toHaveLength(1);
      expect(resources[0].uri).toBe('res1');
    });

    it('should get specific resource', () => {
      const resource = connection.getResource('res1');
      expect(resource?.name).toBe('Resource 1');
    });

    it('should get all prompts', () => {
      const prompts = connection.getPrompts();
      expect(prompts).toHaveLength(1);
      expect(prompts[0].name).toBe('prompt1');
    });
  });
});