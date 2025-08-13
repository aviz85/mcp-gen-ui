import { z } from 'zod';

const TodoSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string().optional(),
  completed: z.boolean(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

type Todo = z.infer<typeof TodoSchema>;

export class TodoService {
  private todos: Map<string, Todo> = new Map();

  constructor() {
    // Add some sample todos
    this.createTodo({
      title: 'Sample Todo 1',
      description: 'This is a sample todo item',
      completed: false,
    });
    this.createTodo({
      title: 'Sample Todo 2',
      completed: true,
    });
  }

  getTools() {
    return [
      {
        name: 'todos.create',
        description: 'Create a new todo item',
        inputSchema: {
          type: 'object',
          properties: {
            title: {
              type: 'string',
              description: 'Todo title',
            },
            description: {
              type: 'string',
              description: 'Todo description (optional)',
            },
            completed: {
              type: 'boolean',
              description: 'Whether the todo is completed',
              default: false,
            },
          },
          required: ['title'],
        },
      },
      {
        name: 'todos.list',
        description: 'List all todos with optional filtering',
        inputSchema: {
          type: 'object',
          properties: {
            completed: {
              type: 'boolean',
              description: 'Filter by completion status',
            },
            search: {
              type: 'string',
              description: 'Search in title and description',
            },
          },
        },
      },
      {
        name: 'todos.update',
        description: 'Update an existing todo',
        inputSchema: {
          type: 'object',
          properties: {
            id: {
              type: 'string',
              description: 'Todo ID',
            },
            title: {
              type: 'string',
              description: 'New title',
            },
            description: {
              type: 'string',
              description: 'New description',
            },
            completed: {
              type: 'boolean',
              description: 'New completion status',
            },
          },
          required: ['id'],
        },
      },
      {
        name: 'todos.delete',
        description: 'Delete a todo',
        inputSchema: {
          type: 'object',
          properties: {
            id: {
              type: 'string',
              description: 'Todo ID to delete',
            },
          },
          required: ['id'],
        },
      },
    ];
  }

  getResources() {
    return [
      {
        uri: 'resource://todos',
        name: 'All Todos',
        description: 'List of all todo items',
        mimeType: 'application/json',
      },
      {
        uri: 'resource://todos/completed',
        name: 'Completed Todos',
        description: 'List of completed todo items',
        mimeType: 'application/json',
      },
      {
        uri: 'resource://todos/pending',
        name: 'Pending Todos',
        description: 'List of pending todo items',
        mimeType: 'application/json',
      },
    ];
  }

  async callTool(name: string, args: any) {
    switch (name) {
      case 'todos.create':
        return this.createTodo(args);
      case 'todos.list':
        return this.listTodos(args);
      case 'todos.update':
        return this.updateTodo(args);
      case 'todos.delete':
        return this.deleteTodo(args);
      default:
        throw new Error(`Unknown tool: ${name}`);
    }
  }

  async readResource(uri: string) {
    switch (uri) {
      case 'resource://todos':
        return {
          uri,
          mimeType: 'application/json',
          text: JSON.stringify(this.getAllTodos(), null, 2),
        };
      case 'resource://todos/completed':
        return {
          uri,
          mimeType: 'application/json',
          text: JSON.stringify(
            this.getAllTodos().filter(t => t.completed),
            null,
            2
          ),
        };
      case 'resource://todos/pending':
        return {
          uri,
          mimeType: 'application/json',
          text: JSON.stringify(
            this.getAllTodos().filter(t => !t.completed),
            null,
            2
          ),
        };
      default:
        throw new Error(`Unknown resource: ${uri}`);
    }
  }

  private createTodo(args: any) {
    const id = Math.random().toString(36).substr(2, 9);
    const now = new Date().toISOString();
    
    const todo: Todo = {
      id,
      title: args.title,
      description: args.description,
      completed: args.completed || false,
      createdAt: now,
      updatedAt: now,
    };
    
    this.todos.set(id, todo);
    
    return {
      content: [
        {
          type: 'text',
          text: `Created todo with ID: ${id}`,
        },
        {
          type: 'json',
          data: todo,
        },
      ],
    };
  }

  private listTodos(args: any) {
    let todos = this.getAllTodos();
    
    if (args.completed !== undefined) {
      todos = todos.filter(t => t.completed === args.completed);
    }
    
    if (args.search) {
      const search = args.search.toLowerCase();
      todos = todos.filter(t =>
        t.title.toLowerCase().includes(search) ||
        t.description?.toLowerCase().includes(search)
      );
    }
    
    return {
      content: [
        {
          type: 'text',
          text: `Found ${todos.length} todo(s)`,
        },
        {
          type: 'json',
          data: todos,
        },
      ],
    };
  }

  private updateTodo(args: any) {
    const todo = this.todos.get(args.id);
    
    if (!todo) {
      return {
        content: [
          {
            type: 'text',
            text: `Todo not found: ${args.id}`,
          },
        ],
        isError: true,
      };
    }
    
    const updated = {
      ...todo,
      ...(args.title !== undefined && { title: args.title }),
      ...(args.description !== undefined && { description: args.description }),
      ...(args.completed !== undefined && { completed: args.completed }),
      updatedAt: new Date().toISOString(),
    };
    
    this.todos.set(args.id, updated);
    
    return {
      content: [
        {
          type: 'text',
          text: `Updated todo: ${args.id}`,
        },
        {
          type: 'json',
          data: updated,
        },
      ],
    };
  }

  private deleteTodo(args: any) {
    const existed = this.todos.has(args.id);
    this.todos.delete(args.id);
    
    return {
      content: [
        {
          type: 'text',
          text: existed
            ? `Deleted todo: ${args.id}`
            : `Todo not found: ${args.id}`,
        },
      ],
      isError: !existed,
    };
  }

  getAllTodos(): Todo[] {
    return Array.from(this.todos.values());
  }
}