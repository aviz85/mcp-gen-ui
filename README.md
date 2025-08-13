# MCP Gen UI

A unified client UI and LLM-assisted UI generator for Model Context Protocol (MCP) servers.

## Features

### Constellation A - Unified Client UI
- **Auto-discovery**: Automatically discovers tools, resources, and prompts from any MCP server
- **Dynamic form generation**: Creates forms from JSON Schema for tool inputs
- **Multi-transport support**: Works with Streamable HTTP, SSE, and stdio transports
- **Real-time streaming**: Handles streaming responses with progress indicators
- **Authentication**: JWT-based auth with Supabase integration

### Constellation B - LLM UI Generator
- **AI-powered UI synthesis**: Generates bespoke UIs based on MCP server capabilities
- **Validated code generation**: Ensures generated UIs only use available MCP operations
- **Sandboxed preview**: Safe execution environment for generated components
- **React code output**: Produces clean, production-ready React components

## Project Structure

```
.
├── apps/
│   ├── web/                 # Main React application
│   └── codegen-preview/     # Sandboxed preview for generated UIs
├── packages/
│   ├── mcp-client/          # MCP client SDK wrapper
│   ├── ui-kit/              # Shared UI components
│   ├── codegen/             # UI generation and validation
│   └── cli/                 # Command-line interface
├── servers/
│   └── reference/           # Reference MCP server implementation
└── configs/
    └── profiles/            # Connection profiles
```

## Quick Start

### Prerequisites
- Node.js >= 18.0.0
- npm >= 9.0.0

### Installation

```bash
# Clone the repository
git clone https://github.com/yourusername/mcp-gen-ui.git
cd mcp-gen-ui

# Install dependencies
npm install

# Copy environment variables
cp .env.example .env
# Edit .env with your configuration
```

### Development

```bash
# Start all development servers
npm run dev

# Or use the CLI
npx mcp-ui dev
```

This starts:
- Web UI at http://localhost:3000
- MCP Reference Server at http://localhost:3002
- Preview App at http://localhost:3001

### Using the CLI

```bash
# Connect to an MCP server
npx mcp-ui connect default

# Execute a tool
npx mcp-ui run todos.create --json '{"title":"New Task"}'

# Generate UI from prompt
npx mcp-ui codegen --prompt prompt.txt --preview
```

## MCP Server Integration

### Supported Transports

1. **Streamable HTTP** (recommended for web apps)
```javascript
{
  transport: 'streamable-http',
  url: 'http://localhost:3002'
}
```

2. **Server-Sent Events** (fallback for streaming)
```javascript
{
  transport: 'sse',
  url: 'http://localhost:3002'
}
```

3. **Standard I/O** (for local processes)
```javascript
{
  transport: 'stdio',
  command: 'node',
  args: ['./server.js']
}
```

### Example MCP Server

The reference server includes example implementations for:
- **Todo management**: CRUD operations for todo items
- **File operations**: Read/write/list files
- **Calculator**: Basic math operations

## UI Generation

### Using the LLM Generator

```javascript
import { LLMUIGenerator } from '@mcp-gen-ui/codegen';

const generator = new LLMUIGenerator(openaiApiKey);

const result = await generator.generate({
  prompt: "Create a todo management interface",
  mcpMetadata: {
    tools: [...],
    resources: [...],
    prompts: [...]
  }
});

// result.spec - UI specification
// result.code - React component code
```

### UI Specification Format

```json
{
  "version": "1.0.0",
  "name": "Todo Manager",
  "components": [
    {
      "type": "form",
      "title": "Create Todo",
      "fields": [...],
      "actions": [
        {
          "name": "submit",
          "toolName": "todos.create"
        }
      ]
    }
  ],
  "metadata": {
    "tools": ["todos.create"],
    "resources": [],
    "prompts": []
  }
}
```

## Deployment

### Using Docker

```bash
# Build and run with Docker Compose
docker-compose up -d

# Or build individual images
docker build -f docker/Dockerfile.server -t mcp-server .
docker build -f docker/Dockerfile.web -t mcp-web .
```

### Environment Variables

```bash
# Required for Supabase Auth
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key

# Required for UI generation
OPENAI_API_KEY=sk-your-api-key

# MCP Server configuration
MCP_SERVER_URL=http://localhost:3002
```

## Testing

```bash
# Run all tests
npm test

# Run tests for specific package
npm run test -w @mcp-gen-ui/mcp-client

# Run tests with coverage
npm run test -- --coverage
```

## Security Considerations

- **Authentication**: All MCP operations require valid JWT tokens
- **Sandboxing**: Generated UIs run in isolated iframes with strict CSP
- **Validation**: All generated code is validated against available MCP operations
- **Sanitization**: User inputs and generated content are sanitized
- **RBAC**: Tool-level access control with prefix-based authorization

## Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

MIT License - see LICENSE file for details

## Acknowledgments

- Built with the [Model Context Protocol SDK](https://github.com/anthropics/model-context-protocol)
- UI components from [Radix UI](https://www.radix-ui.com/)
- Styling with [Tailwind CSS](https://tailwindcss.com/)