const express = require('express');
const cors = require('cors');

const app = express();
const PORT = 3003;

app.use(cors());
app.use(express.json());

// Mock data
let todos = [
  { id: 1, text: "Learn MCP Protocol", completed: false },
  { id: 2, text: "Build React Interface", completed: true },
  { id: 3, text: "Test with AI Generation", completed: false }
];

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
  } catch (error) {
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

// Tools list endpoint
app.post('/tools/list', async (req, res) => {
  try {
    const tools = [
      {
        name: 'todos_list',
        description: 'List all todos',
        inputSchema: {
          type: 'object',
          properties: {},
        },
      },
      {
        name: 'todos_create',
        description: 'Create a new todo',
        inputSchema: {
          type: 'object',
          properties: {
            text: {
              type: 'string',
              description: 'The todo text',
            },
          },
          required: ['text'],
        },
      },
      {
        name: 'todos_complete',
        description: 'Mark a todo as completed',
        inputSchema: {
          type: 'object',
          properties: {
            id: {
              type: 'number',
              description: 'The todo ID',
            },
          },
          required: ['id'],
        },
      },
      {
        name: 'calculate',
        description: 'Perform basic calculations',
        inputSchema: {
          type: 'object',
          properties: {
            expression: {
              type: 'string',
              description: 'Mathematical expression to evaluate (e.g., "2 + 3 * 4")',
            },
          },
          required: ['expression'],
        },
      }
    ];

    res.json({
      jsonrpc: '2.0',
      id: req.body.id || '1',
      result: {
        tools: tools,
      },
    });
  } catch (error) {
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

// Tool execution endpoint
app.post('/tools/call', async (req, res) => {
  try {
    const { name, arguments: args } = req.body.params || {};
    let result;

    switch (name) {
      case 'todos_list':
        result = { todos: todos };
        break;

      case 'todos_create':
        if (!args.text) {
          throw new Error('Text is required');
        }
        const newTodo = {
          id: Math.max(...todos.map(t => t.id), 0) + 1,
          text: args.text,
          completed: false
        };
        todos.push(newTodo);
        result = { todo: newTodo, message: 'Todo created successfully' };
        break;

      case 'todos_complete':
        if (!args.id) {
          throw new Error('ID is required');
        }
        const todo = todos.find(t => t.id === Number(args.id));
        if (!todo) {
          throw new Error('Todo not found');
        }
        todo.completed = true;
        result = { todo: todo, message: 'Todo marked as completed' };
        break;

      case 'calculate':
        if (!args.expression) {
          throw new Error('Expression is required');
        }
        // Simple math evaluation (unsafe in production, but ok for demo)
        try {
          const mathResult = eval(args.expression.replace(/[^0-9+\-*/.() ]/g, ''));
          result = { 
            expression: args.expression, 
            result: mathResult,
            message: `${args.expression} = ${mathResult}`
          };
        } catch (e) {
          throw new Error('Invalid mathematical expression');
        }
        break;

      default:
        throw new Error(`Unknown tool: ${name}`);
    }

    res.json({
      jsonrpc: '2.0',
      id: req.body.id || '1',
      result: result,
    });

  } catch (error) {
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
  console.log('  POST /mcp/v1/initialize');
  console.log('  POST /tools/list');
  console.log('  POST /tools/call');
  console.log('  GET  /health');
});