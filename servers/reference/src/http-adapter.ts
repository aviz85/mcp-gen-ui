import { Router } from 'express';
import type { Server } from '@modelcontextprotocol/sdk/server/index.js';

export function createHttpAdapter(server: Server): Router {
  const router = Router();

  // Initialize endpoint
  router.post('/initialize', async (req, res) => {
    try {
      const result = await server.handleRequest({
        jsonrpc: '2.0',
        id: req.body.id || '1',
        method: 'initialize',
        params: req.body.params || {},
      });
      res.json(result);
    } catch (error: any) {
      res.status(500).json({
        jsonrpc: '2.0',
        id: req.body.id || '1',
        error: {
          code: -32603,
          message: error.message || 'Internal error',
        },
      });
    }
  });

  // Tools endpoints
  router.post('/tools/list', async (req, res) => {
    try {
      const result = await server.handleRequest({
        jsonrpc: '2.0',
        id: req.body.id || '1',
        method: 'tools/list',
        params: req.body.params || {},
      });
      res.json(result);
    } catch (error: any) {
      res.status(500).json({
        jsonrpc: '2.0',
        id: req.body.id || '1',
        error: {
          code: -32603,
          message: error.message || 'Internal error',
        },
      });
    }
  });

  router.post('/tools/call', async (req, res) => {
    try {
      const result = await server.handleRequest({
        jsonrpc: '2.0',
        id: req.body.id || '1',
        method: 'tools/call',
        params: req.body.params || {},
      });
      res.json(result);
    } catch (error: any) {
      res.status(500).json({
        jsonrpc: '2.0',
        id: req.body.id || '1',
        error: {
          code: -32603,
          message: error.message || 'Internal error',
        },
      });
    }
  });

  // Resources endpoints
  router.post('/resources/list', async (req, res) => {
    try {
      const result = await server.handleRequest({
        jsonrpc: '2.0',
        id: req.body.id || '1',
        method: 'resources/list',
        params: req.body.params || {},
      });
      res.json(result);
    } catch (error: any) {
      res.status(500).json({
        jsonrpc: '2.0',
        id: req.body.id || '1',
        error: {
          code: -32603,
          message: error.message || 'Internal error',
        },
      });
    }
  });

  router.post('/resources/read', async (req, res) => {
    try {
      const result = await server.handleRequest({
        jsonrpc: '2.0',
        id: req.body.id || '1',
        method: 'resources/read',
        params: req.body.params || {},
      });
      res.json(result);
    } catch (error: any) {
      res.status(500).json({
        jsonrpc: '2.0',
        id: req.body.id || '1',
        error: {
          code: -32603,
          message: error.message || 'Internal error',
        },
      });
    }
  });

  // Prompts endpoints
  router.post('/prompts/list', async (req, res) => {
    try {
      const result = await server.handleRequest({
        jsonrpc: '2.0',
        id: req.body.id || '1',
        method: 'prompts/list',
        params: req.body.params || {},
      });
      res.json(result);
    } catch (error: any) {
      res.status(500).json({
        jsonrpc: '2.0',
        id: req.body.id || '1',
        error: {
          code: -32603,
          message: error.message || 'Internal error',
        },
      });
    }
  });

  router.post('/prompts/get', async (req, res) => {
    try {
      const result = await server.handleRequest({
        jsonrpc: '2.0',
        id: req.body.id || '1',
        method: 'prompts/get',
        params: req.body.params || {},
      });
      res.json(result);
    } catch (error: any) {
      res.status(500).json({
        jsonrpc: '2.0',
        id: req.body.id || '1',
        error: {
          code: -32603,
          message: error.message || 'Internal error',
        },
      });
    }
  });

  // Generic JSON-RPC endpoint
  router.post('/', async (req, res) => {
    try {
      const result = await server.handleRequest(req.body);
      res.json(result);
    } catch (error: any) {
      res.status(500).json({
        jsonrpc: '2.0',
        id: req.body.id || '1',
        error: {
          code: -32603,
          message: error.message || 'Internal error',
        },
      });
    }
  });

  return router;
}