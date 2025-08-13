import { readFile, writeFile, readdir, stat } from 'fs/promises';
import { join, basename } from 'path';
import { z } from 'zod';

export class FileService {
  private basePath = process.cwd();

  getTools() {
    return [
      {
        name: 'files.read',
        description: 'Read the contents of a file',
        inputSchema: {
          type: 'object',
          properties: {
            path: {
              type: 'string',
              description: 'Relative path to the file',
            },
          },
          required: ['path'],
        },
      },
      {
        name: 'files.write',
        description: 'Write content to a file',
        inputSchema: {
          type: 'object',
          properties: {
            path: {
              type: 'string',
              description: 'Relative path to the file',
            },
            content: {
              type: 'string',
              description: 'Content to write',
            },
          },
          required: ['path', 'content'],
        },
      },
      {
        name: 'files.list',
        description: 'List files in a directory',
        inputSchema: {
          type: 'object',
          properties: {
            path: {
              type: 'string',
              description: 'Relative path to the directory',
              default: '.',
            },
          },
        },
      },
    ];
  }

  getResources() {
    return [
      {
        uri: 'resource://files/readme',
        name: 'README',
        description: 'Project README file',
        mimeType: 'text/markdown',
      },
      {
        uri: 'resource://files/package',
        name: 'Package JSON',
        description: 'Package configuration',
        mimeType: 'application/json',
      },
    ];
  }

  async callTool(name: string, args: any) {
    switch (name) {
      case 'files.read':
        return this.readFile(args);
      case 'files.write':
        return this.writeFile(args);
      case 'files.list':
        return this.listFiles(args);
      default:
        throw new Error(`Unknown tool: ${name}`);
    }
  }

  async readResource(uri: string) {
    switch (uri) {
      case 'resource://files/readme':
        try {
          const content = await readFile(join(this.basePath, 'README.md'), 'utf-8');
          return {
            uri,
            mimeType: 'text/markdown',
            text: content,
          };
        } catch {
          return {
            uri,
            mimeType: 'text/markdown',
            text: '# MCP Reference Server\n\nNo README found.',
          };
        }
      case 'resource://files/package':
        try {
          const content = await readFile(join(this.basePath, 'package.json'), 'utf-8');
          return {
            uri,
            mimeType: 'application/json',
            text: content,
          };
        } catch {
          return {
            uri,
            mimeType: 'application/json',
            text: '{}',
          };
        }
      default:
        throw new Error(`Unknown resource: ${uri}`);
    }
  }

  private async readFile(args: any) {
    try {
      const safePath = this.getSafePath(args.path);
      const content = await readFile(safePath, 'utf-8');
      
      return {
        content: [
          {
            type: 'text',
            text: content,
          },
        ],
      };
    } catch (error: any) {
      return {
        content: [
          {
            type: 'text',
            text: `Error reading file: ${error.message}`,
          },
        ],
        isError: true,
      };
    }
  }

  private async writeFile(args: any) {
    try {
      const safePath = this.getSafePath(args.path);
      await writeFile(safePath, args.content, 'utf-8');
      
      return {
        content: [
          {
            type: 'text',
            text: `Successfully wrote ${args.content.length} bytes to ${args.path}`,
          },
        ],
      };
    } catch (error: any) {
      return {
        content: [
          {
            type: 'text',
            text: `Error writing file: ${error.message}`,
          },
        ],
        isError: true,
      };
    }
  }

  private async listFiles(args: any) {
    try {
      const dirPath = this.getSafePath(args.path || '.');
      const entries = await readdir(dirPath, { withFileTypes: true });
      
      const files = await Promise.all(
        entries.map(async (entry) => {
          const fullPath = join(dirPath, entry.name);
          const stats = await stat(fullPath);
          
          return {
            name: entry.name,
            type: entry.isDirectory() ? 'directory' : 'file',
            size: stats.size,
            modified: stats.mtime.toISOString(),
          };
        })
      );
      
      return {
        content: [
          {
            type: 'text',
            text: `Found ${files.length} items in ${args.path || '.'}`,
          },
          {
            type: 'json',
            data: files,
          },
        ],
      };
    } catch (error: any) {
      return {
        content: [
          {
            type: 'text',
            text: `Error listing files: ${error.message}`,
          },
        ],
        isError: true,
      };
    }
  }

  private getSafePath(relativePath: string): string {
    // Prevent path traversal attacks
    const normalized = join(this.basePath, relativePath);
    if (!normalized.startsWith(this.basePath)) {
      throw new Error('Invalid path: attempted to access outside base directory');
    }
    return normalized;
  }
}