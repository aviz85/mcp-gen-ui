# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is an MCP (Model Context Protocol) driven application with two main constellations:
- **Constellation A**: Unified Client UI that connects to any MCP server, discovers capabilities, and provides a clean interface for executing tools and browsing resources
- **Constellation B**: LLM-Assisted UI Generator that synthesizes bespoke, task-specific frontend UIs based on MCP server metadata

## Architecture

### Core Components
- **Client SDK Layer**: TypeScript wrapper over `@modelcontextprotocol/sdk` providing unified API for MCP connections
- **Transport Layer**: Supports Streamable HTTP (primary), SSE (fallback), and stdio (local development)
- **Security Layer**: JWT-based authentication with Supabase Auth integration
- **UI Layer A**: Auto-discovery of tools/resources with JSON Schema-based form generation
- **UI Layer B**: LLM-powered UI generation with validation, codegen, and sandboxed preview

### Directory Structure
```
.
├─ apps/
│  ├─ web/                 # React app (Constellation A UI)
│  └─ codegen-preview/     # Sandbox for generated UIs (Constellation B)
├─ packages/
│  ├─ mcp-client/          # Client SDK wrapper
│  ├─ ui-kit/              # Shared UI components
│  └─ codegen/             # UI spec, validators, React codegen
├─ servers/
│  └─ reference/           # Reference MCP server implementation
└─ configs/
   └─ profiles/            # Connection profiles
```

## Development Commands

### Project Setup
```bash
# Install dependencies (when package.json exists)
npm install

# Start development server
npm run dev

# Run tests
npm test

# Type checking
npm run typecheck

# Linting
npm run lint

# Build for production
npm run build
```

### CLI Commands (once implemented)
```bash
# Start local dev server
mcp-ui dev

# Connect to MCP server profile
mcp-ui connect <profile>

# Execute tool headlessly
mcp-ui run <tool> --json '...'

# Generate UI from prompt
mcp-ui codegen --profile <p> --prompt <file>
```

## Key Implementation Guidelines

### MCP Client Development
- Use `McpConnection` class as the primary abstraction for MCP server interactions
- Handle three transport types: `streamable-http`, `stdio`, and `sse`
- Implement proper error mapping and retry logic with exponential backoff
- Include correlation IDs for all operations for observability

### Security Considerations
- Always forward JWT tokens as `Authorization: Bearer <token>` headers
- Validate Supabase JWTs server-side via JWKS or Admin client
- Implement per-tool RBAC with prefix-based authorization
- Sanitize logs and apply PII redaction where necessary

### UI Development (Constellation A)
- Generate forms from JSON Schema with proper validation
- Support streaming responses with progress indicators
- Implement proper backpressure handling for streams
- Provide cancel/retry capabilities for long-running operations

### LLM UI Generation (Constellation B)
- Validate generated UI specs against MCP metadata
- Restrict codegen to safe component patterns
- Run generated code in sandboxed iframes with CSP
- Enforce that only declared tools/resources are invokable

### Testing Requirements
- Unit test schema-to-form mappings and transport adapters
- Contract test against simulated MCP servers
- E2E test streaming, cancellations, and error handling
- Property test with random JSON Schema inputs

## Environment Variables
```bash
MCP_TRANSPORT=streamable-http
MCP_SERVER_URL=http://localhost:3000
MCP_SERVER_COMMAND=node
MCP_SERVER_ARGS=./server.js
AUTH_JWT=<token>
SUPABASE_URL=https://xxx.supabase.co
SUPABASE_ANON_KEY=<key>
```

## MCP Server Reference Profile
Tools should follow this pattern:
- Namespace: `domain.action` (e.g., `todos.create`, `todos.list`)
- Return format: JSON with `status`, `data`, optional `progress`, and `errors`
- Input validation: JSON Schema with examples and defaults
- Streaming: Emit progress chunks for long-running tasks

Resources should provide:
- URI format: `resource://type` (e.g., `resource://todos`)
- Pagination support with filters
- Structured error objects with machine-readable codes