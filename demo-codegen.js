#!/usr/bin/env node

// Demo script for MCP UI code generation
// This simulates the LLM-powered UI generation process

import fs from 'fs/promises';
import path from 'path';

const SERVER_URL = 'http://localhost:3002';

// Simulate fetching MCP server metadata
async function getMcpMetadata() {
    try {
        // Fetch tools
        const toolsResponse = await fetch(`${SERVER_URL}/mcp/v1/tools/list`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                jsonrpc: '2.0',
                id: '1',
                method: 'tools/list',
                params: {}
            })
        });
        const toolsResult = await toolsResponse.json();
        const tools = toolsResult.result?.tools || [];

        // Fetch resources
        const resourcesResponse = await fetch(`${SERVER_URL}/mcp/v1/resources/list`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                jsonrpc: '2.0',
                id: '2',
                method: 'resources/list',
                params: {}
            })
        });
        const resourcesResult = await resourcesResponse.json();
        const resources = resourcesResult.result?.resources || [];

        return { tools, resources, prompts: [] };
    } catch (error) {
        console.error('❌ Could not connect to MCP server:', error.message);
        console.log('Make sure the MCP server is running on http://localhost:3002');
        process.exit(1);
    }
}

// Generate UI specification based on prompt (mock LLM)
function generateUISpec(prompt, mcpMetadata) {
    const lowerPrompt = prompt.toLowerCase();
    
    console.log('🤖 Analyzing prompt and MCP capabilities...');
    console.log(`Available tools: ${mcpMetadata.tools.map(t => t.name).join(', ')}`);
    console.log(`Available resources: ${mcpMetadata.resources.map(r => r.name).join(', ')}`);
    
    if (lowerPrompt.includes('todo') || lowerPrompt.includes('task')) {
        return {
            version: "1.0.0",
            name: "TodoManager",
            description: "Comprehensive todo management interface",
            components: [
                {
                    type: "form",
                    title: "Create New Todo",
                    description: "Add a new todo item to your list",
                    fields: [
                        {
                            name: "title",
                            label: "Todo Title",
                            type: "text",
                            required: true,
                            placeholder: "Enter todo title"
                        },
                        {
                            name: "description",
                            label: "Description",
                            type: "textarea",
                            placeholder: "Optional description"
                        }
                    ],
                    actions: [
                        {
                            name: "submit",
                            label: "Create Todo",
                            type: "submit",
                            variant: "primary",
                            toolName: "todos.create"
                        }
                    ],
                    layout: "vertical"
                },
                {
                    type: "table",
                    title: "Your Todos",
                    description: "Manage your todo items",
                    fields: [
                        { name: "title", label: "Title", type: "text" },
                        { name: "description", label: "Description", type: "text" },
                        { name: "completed", label: "Status", type: "boolean" },
                        { name: "createdAt", label: "Created", type: "text" }
                    ],
                    actions: [
                        {
                            name: "refresh",
                            label: "Refresh List",
                            type: "button",
                            variant: "secondary",
                            toolName: "todos.list"
                        }
                    ]
                }
            ],
            theme: {
                primaryColor: "#007bff",
                darkMode: false
            },
            metadata: {
                tools: ["todos.create", "todos.list", "todos.update", "todos.delete"],
                resources: ["resource://todos"],
                prompts: []
            }
        };
    }
    
    // Default generic interface
    return {
        version: "1.0.0",
        name: "CustomInterface",
        description: "Generated interface based on your requirements",
        components: [
            {
                type: "custom",
                title: "Custom Component",
                description: `Generated for: "${prompt}"`,
                fields: [
                    {
                        name: "input",
                        label: "Input",
                        type: "text",
                        placeholder: "Enter your input"
                    }
                ]
            }
        ],
        metadata: {
            tools: [],
            resources: [],
            prompts: []
        }
    };
}

// Generate React component code from UI spec
function generateReactCode(spec) {
    console.log('⚛️ Generating React component code...');
    
    return `import React, { useState, useEffect } from 'react';
import { 
  Button, 
  Card, 
  CardContent, 
  CardHeader, 
  CardTitle, 
  Input, 
  Label, 
  Textarea,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@mcp-gen-ui/ui-kit';

interface ${spec.name}Props {
  onToolCall?: (toolName: string, args: any) => Promise<any>;
}

export function ${spec.name}({ onToolCall }: ${spec.name}Props) {
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const formData = new FormData(event.target as HTMLFormElement);
    const args: any = {};
    
    for (const [key, value] of formData.entries()) {
      args[key] = value;
    }

    try {
      setLoading(true);
      if (onToolCall) {
        const result = await onToolCall('${spec.metadata.tools[0] || 'unknown'}', args);
        console.log('Tool result:', result);
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    try {
      setLoading(true);
      if (onToolCall) {
        const result = await onToolCall('${spec.metadata.tools[1] || 'unknown'}', {});
        if (result.content && result.content[1]?.data) {
          setData(result.content[1].data);
        }
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 p-6">
      <h1 className="text-3xl font-bold text-gray-900">${spec.name}</h1>
      <p className="text-gray-600">${spec.description}</p>
      
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-700">
          Error: {error}
        </div>
      )}

      ${spec.components.map((component, index) => {
        if (component.type === 'form') {
          return `
      <Card>
        <CardHeader>
          <CardTitle>${component.title}</CardTitle>
          <p className="text-sm text-gray-600">${component.description || ''}</p>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            ${component.fields?.map(field => `
            <div className="space-y-2">
              <Label htmlFor="${field.name}">
                ${field.label}${field.required ? ' *' : ''}
              </Label>
              ${field.type === 'textarea' ? 
                `<Textarea 
                  id="${field.name}"
                  name="${field.name}"
                  placeholder="${field.placeholder || ''}"
                  ${field.required ? 'required' : ''}
                />` :
                `<Input
                  id="${field.name}"
                  name="${field.name}"
                  type="${field.type}"
                  placeholder="${field.placeholder || ''}"
                  ${field.required ? 'required' : ''}
                />`
              }
            </div>`).join('') || ''}
            
            <div className="flex gap-2 pt-4">
              ${component.actions?.map(action => `
              <Button 
                type="${action.type === 'submit' ? 'submit' : 'button'}"
                variant="${action.variant || 'default'}"
                disabled={loading}
              >
                {loading ? 'Processing...' : '${action.label}'}
              </Button>`).join('') || ''}
            </div>
          </form>
        </CardContent>
      </Card>`;
        } else if (component.type === 'table') {
          return `
      <Card>
        <CardHeader>
          <CardTitle>${component.title}</CardTitle>
          <p className="text-sm text-gray-600">${component.description || ''}</p>
          <div className="flex gap-2">
            ${component.actions?.map(action => `
            <Button
              onClick={handleRefresh}
              variant="${action.variant || 'outline'}"
              disabled={loading}
            >
              ${action.label}
            </Button>`).join('') || ''}
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                ${component.fields?.map(field => `
                <TableHead>${field.label}</TableHead>`).join('') || ''}
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={${component.fields?.length || 1}} className="text-center text-gray-500">
                    {loading ? 'Loading...' : 'No data available. Click "Refresh List" to load data.'}
                  </TableCell>
                </TableRow>
              ) : (
                data.map((item, index) => (
                  <TableRow key={index}>
                    ${component.fields?.map(field => `
                    <TableCell>
                      {field.type === 'boolean' 
                        ? (item.${field.name} ? 'Completed' : 'Pending')
                        : item.${field.name} || '-'
                      }
                    </TableCell>`).join('') || ''}
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>`;
        }
        return '';
      }).join('')}
    </div>
  );
}

export default ${spec.name};`;
}

// Main demo function
async function runDemo() {
    console.log('🚀 MCP UI Code Generation Demo');
    console.log('=====================================');
    
    // Check command line arguments
    const args = process.argv.slice(2);
    const prompt = args.join(' ') || 'Create a todo management interface';
    
    console.log(`📝 Prompt: "${prompt}"`);
    console.log('');
    
    // Get MCP server capabilities
    console.log('🔌 Connecting to MCP server...');
    const mcpMetadata = await getMcpMetadata();
    console.log('✅ Connected successfully!');
    console.log('');
    
    // Generate UI specification
    console.log('🎨 Generating UI specification...');
    const uiSpec = generateUISpec(prompt, mcpMetadata);
    console.log('✅ UI specification generated!');
    console.log('');
    
    // Generate React code
    const reactCode = generateReactCode(uiSpec);
    console.log('✅ React component code generated!');
    console.log('');
    
    // Save outputs
    const outputDir = './generated-ui';
    await fs.mkdir(outputDir, { recursive: true });
    
    await fs.writeFile(
        path.join(outputDir, 'ui-spec.json'),
        JSON.stringify(uiSpec, null, 2)
    );
    
    await fs.writeFile(
        path.join(outputDir, 'Component.tsx'),
        reactCode
    );
    
    console.log('📁 Generated files:');
    console.log(`   - ${outputDir}/ui-spec.json`);
    console.log(`   - ${outputDir}/Component.tsx`);
    console.log('');
    
    console.log('🎉 Code generation complete!');
    console.log('');
    console.log('📋 UI Specification Summary:');
    console.log(`   Name: ${uiSpec.name}`);
    console.log(`   Components: ${uiSpec.components.length}`);
    console.log(`   Tools used: ${uiSpec.metadata.tools.join(', ') || 'none'}`);
    console.log(`   Resources: ${uiSpec.metadata.resources.join(', ') || 'none'}`);
}

// Run the demo
if (import.meta.url === `file://${process.argv[1]}`) {
    runDemo().catch(console.error);
}