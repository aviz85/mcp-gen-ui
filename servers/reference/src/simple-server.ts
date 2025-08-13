import express from 'express';
import cors from 'cors';
import { TodoService } from './services/todo.js';
import { FileService } from './services/file.js';
import { CalculatorService } from './services/calculator.js';

const app = express();
const PORT = process.env.PORT || 3002;

app.use(cors());
app.use(express.json());

// Initialize services
const todoService = new TodoService();
const fileService = new FileService();
const calculatorService = new CalculatorService();

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', mode: 'http' });
});

// Initialize endpoint
app.post('/mcp/v1/initialize', async (req, res) => {
  try {
    res.json({
      jsonrpc: '2.0',
      id: req.body.id || '1',
      result: {
        protocolVersion: '2024-11-05',
        capabilities: {
          tools: {},
          resources: {},
          prompts: {},
          logging: {},
        },
        serverInfo: {
          name: 'mcp-reference-server',
          version: '1.0.0',
        },
      },
    });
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
app.post('/mcp/v1/tools/list', async (req, res) => {
  try {
    res.json({
      jsonrpc: '2.0',
      id: req.body.id || '1',
      result: {
        tools: [
          ...todoService.getTools(),
          ...fileService.getTools(),
          ...calculatorService.getTools(),
        ],
      },
    });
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

app.post('/mcp/v1/tools/call', async (req, res) => {
  try {
    const { name, arguments: args } = req.body.params || {};
    
    let result;
    if (name.startsWith('todos.')) {
      result = await todoService.callTool(name, args);
    } else if (name.startsWith('files.')) {
      result = await fileService.callTool(name, args);
    } else if (name.startsWith('calculator.')) {
      result = await calculatorService.callTool(name, args);
    } else {
      throw new Error(`Tool not found: ${name}`);
    }
    
    res.json({
      jsonrpc: '2.0',
      id: req.body.id || '1',
      result,
    });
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
app.post('/mcp/v1/resources/list', async (req, res) => {
  try {
    res.json({
      jsonrpc: '2.0',
      id: req.body.id || '1',
      result: {
        resources: [
          ...todoService.getResources(),
          ...fileService.getResources(),
        ],
      },
    });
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

app.post('/mcp/v1/resources/read', async (req, res) => {
  try {
    const { uri } = req.body.params || {};
    
    let result;
    if (uri.startsWith('resource://todos')) {
      result = await todoService.readResource(uri);
    } else if (uri.startsWith('resource://files')) {
      result = await fileService.readResource(uri);
    } else {
      throw new Error(`Resource not found: ${uri}`);
    }
    
    res.json({
      jsonrpc: '2.0',
      id: req.body.id || '1',
      result,
    });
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
app.post('/mcp/v1/prompts/list', async (req, res) => {
  try {
    res.json({
      jsonrpc: '2.0',
      id: req.body.id || '1',
      result: {
        prompts: [
          {
            name: 'create-todo-list',
            description: 'Generate a todo list based on a project description',
            arguments: [
              {
                name: 'project',
                description: 'Project description',
                required: true,
              },
            ],
          },
          {
            name: 'summarize-todos',
            description: 'Summarize the current todo list',
          },
        ],
      },
    });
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

app.post('/mcp/v1/prompts/get', async (req, res) => {
  try {
    const { name, arguments: args } = req.body.params || {};
    
    let result;
    switch (name) {
      case 'create-todo-list':
        result = {
          messages: [
            {
              role: 'system',
              content: {
                type: 'text',
                text: 'You are a helpful assistant that creates structured todo lists.',
              },
            },
            {
              role: 'user',
              content: {
                type: 'text',
                text: `Create a todo list for the following project: ${args?.project || 'General project'}`,
              },
            },
          ],
        };
        break;
        
      case 'summarize-todos':
        const todos = todoService.getAllTodos();
        result = {
          messages: [
            {
              role: 'user',
              content: {
                type: 'text',
                text: `Summarize these todos: ${JSON.stringify(todos)}`,
              },
            },
          ],
        };
        break;
        
      default:
        throw new Error(`Prompt not found: ${name}`);
    }
    
    res.json({
      jsonrpc: '2.0',
      id: req.body.id || '1',
      result,
    });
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
app.post('/mcp/v1', async (req, res) => {
  try {
    const { method, params } = req.body;
    
    switch (method) {
      case 'initialize':
        res.json({
          jsonrpc: '2.0',
          id: req.body.id || '1',
          result: {
            protocolVersion: '2024-11-05',
            capabilities: {
              tools: {},
              resources: {},
              prompts: {},
            },
            serverInfo: {
              name: 'mcp-reference-server',
              version: '1.0.0',
            },
          },
        });
        break;
      default:
        res.status(404).json({
          jsonrpc: '2.0',
          id: req.body.id || '1',
          error: {
            code: -32601,
            message: `Method not found: ${method}`,
          },
        });
    }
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

app.listen(PORT, () => {
  console.log(`MCP Reference Server running on http://localhost:${PORT}`);
  console.log('Available endpoints:');
  console.log(`  Health: http://localhost:${PORT}/health`);
  console.log(`  MCP: http://localhost:${PORT}/mcp/v1`);
});