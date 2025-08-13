import { describe, it, expect, beforeEach, vi } from 'vitest';
import { StreamableHttpTransport } from './streamable-http.js';

// Mock fetch
global.fetch = vi.fn();

describe('StreamableHttpTransport', () => {
  let transport: StreamableHttpTransport;

  beforeEach(() => {
    vi.clearAllMocks();
    transport = new StreamableHttpTransport({
      transport: 'streamable-http',
      url: 'http://localhost:3000',
    });
  });

  describe('constructor', () => {
    it('should throw error if URL is not provided', () => {
      expect(() => new StreamableHttpTransport({
        transport: 'streamable-http',
      })).toThrow('URL is required');
    });
  });

  describe('connect', () => {
    it('should send initialize request on connect', async () => {
      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          result: {
            name: 'test-server',
            version: '1.0.0',
            protocolVersion: '2024-11-05',
            capabilities: {
              tools: true,
              resources: true,
            },
          },
        }),
      });

      await transport.connect();
      
      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining('http://localhost:3000'),
        expect.objectContaining({
          method: 'POST',
          headers: expect.objectContaining({
            'Content-Type': 'application/json',
          }),
          body: expect.stringContaining('initialize'),
        })
      );
    });

    it('should not reconnect if already connected', async () => {
      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({ result: {} }),
      });

      await transport.connect();
      vi.clearAllMocks();
      
      await transport.connect();
      expect(global.fetch).not.toHaveBeenCalled();
    });
  });

  describe('sendRequest', () => {
    it('should send request with correct format', async () => {
      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          result: { success: true },
        }),
      });

      const result = await transport.sendRequest('test-method', { arg: 'value' });
      
      expect(global.fetch).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          method: 'POST',
          body: expect.stringContaining('"method":"test-method"'),
        })
      );
      
      expect(result).toEqual({ success: true });
    });

    it('should throw error on HTTP error', async () => {
      (global.fetch as any).mockResolvedValueOnce({
        ok: false,
        status: 500,
        statusText: 'Internal Server Error',
      });

      await expect(transport.sendRequest('test-method')).rejects.toThrow('HTTP 500');
    });

    it('should handle streaming responses', async () => {
      const chunks = [
        'data: {"type":"chunk","content":"part1"}\\n',
        'data: {"type":"chunk","content":"part2"}\\n',
        'data: {"type":"complete","result":{"done":true}}\\n',
      ];
      
      let chunkIndex = 0;
      const reader = {
        read: vi.fn().mockImplementation(async () => {
          if (chunkIndex < chunks.length) {
            return {
              done: false,
              value: new TextEncoder().encode(chunks[chunkIndex++]),
            };
          }
          return { done: true };
        }),
        releaseLock: vi.fn(),
      };

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        headers: {
          get: () => 'text/event-stream',
        },
        body: {
          getReader: () => reader,
        },
      });

      const result = await transport.sendRequest('stream-method');
      expect(result).toEqual({ done: true });
    });
  });

  describe('disconnect', () => {
    it('should abort pending requests on disconnect', async () => {
      const abortSpy = vi.fn();
      (global as any).AbortController = vi.fn(() => ({
        abort: abortSpy,
        signal: {},
      }));

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({ result: {} }),
      });

      await transport.connect();
      await transport.disconnect();
      
      expect(abortSpy).toHaveBeenCalled();
    });
  });
});