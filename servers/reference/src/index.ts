import express from 'express';
import cors from 'cors';
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { 
  ListToolsRequestSchema,
  CallToolRequestSchema,
  ListResourcesRequestSchema,
  ReadResourceRequestSchema,
  ListPromptsRequestSchema,
  GetPromptRequestSchema
} from '@modelcontextprotocol/sdk/types.js';
import { TodoService } from './services/todo.js';
import { FileService } from './services/file.js';
import { CalculatorService } from './services/calculator.js';
import { createHttpAdapter } from './http-adapter.js';
import dotenv from 'dotenv';

dotenv.config();

const PORT = process.env.PORT || 3002;
const isStdio = process.argv.includes('--stdio');

// Create MCP server
const server = new Server(
  {
    name: 'mcp-reference-server',
    version: '1.0.0',
  },
  {
    capabilities: {
      tools: {},
      resources: {},
      prompts: {},
      logging: {},
    },
  }
);

// Initialize services
const todoService = new TodoService();
const fileService = new FileService();
const calculatorService = new CalculatorService();

// Register tools
server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: [
    ...todoService.getTools(),
    ...fileService.getTools(),
    ...calculatorService.getTools(),
  ],
}));

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;
  
  // Route to appropriate service
  if (name.startsWith('todos.')) {
    return todoService.callTool(name, args);
  } else if (name.startsWith('files.')) {
    return fileService.callTool(name, args);
  } else if (name.startsWith('calculator.')) {
    return calculatorService.callTool(name, args);
  }
  
  throw new Error(`Tool not found: ${name}`);
});

// Register resources
server.setRequestHandler(ListResourcesRequestSchema, async () => ({
  resources: [
    ...todoService.getResources(),
    ...fileService.getResources(),
  ],
}));

server.setRequestHandler(ReadResourceRequestSchema, async (request) => {
  const { uri } = request.params;
  
  if (uri.startsWith('resource://todos')) {
    return todoService.readResource(uri);
  } else if (uri.startsWith('resource://files')) {
    return fileService.readResource(uri);
  }
  
  throw new Error(`Resource not found: ${uri}`);
});

// Register prompts
server.setRequestHandler(ListPromptsRequestSchema, async () => ({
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
}));

server.setRequestHandler(GetPromptRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;
  
  switch (name) {
    case 'create-todo-list':
      return {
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
      
    case 'summarize-todos':
      const todos = todoService.getAllTodos();
      return {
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
      
    default:
      throw new Error(`Prompt not found: ${name}`);
  }
});

// Set up logging
server.setRequestHandler('logging/setLevel', async (request) => {
  const { level } = request.params as any;
  console.log(`Logging level set to: ${level}`);
  return {};
});

// Start server
if (isStdio) {
  // Run as stdio server
  const transport = new StdioServerTransport();
  server.connect(transport).catch(console.error);
  console.error('MCP Reference Server running in stdio mode');
} else {
  // Run as HTTP server
  const app = express();
  
  app.use(cors());
  app.use(express.json());
  
  // Create HTTP adapter
  const httpAdapter = createHttpAdapter(server);
  app.use('/mcp/v1', httpAdapter);
  
  // Health check
  app.get('/health', (req, res) => {
    res.json({ status: 'ok', mode: 'http' });
  });
  
  app.listen(PORT, () => {
    console.log(`MCP Reference Server running on http://localhost:${PORT}`);
  });
}