import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, FormBuilder, StreamViewer } from '@mcp-gen-ui/ui-kit';
import { useMcpStore } from '@/store/mcp-store.js';
import type { McpTool } from '@mcp-gen-ui/mcp-client';

export function ToolsPanel() {
  const { tools, callTool } = useMcpStore();
  const [selectedTool, setSelectedTool] = useState<McpTool | null>(null);
  const [result, setResult] = useState<any>(null);
  const [isExecuting, setIsExecuting] = useState(false);

  const handleToolSelect = (tool: McpTool) => {
    setSelectedTool(tool);
    setResult(null);
  };

  const handleToolExecute = async (data: any) => {
    if (!selectedTool) return;
    
    setIsExecuting(true);
    try {
      const response = await callTool(selectedTool.name, data);
      setResult(response);
    } catch (error: any) {
      setResult({
        isError: true,
        content: [
          {
            type: 'text',
            text: error.message || 'Tool execution failed',
          },
        ],
      });
    } finally {
      setIsExecuting(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      <Card className="lg:col-span-1">
        <CardHeader>
          <CardTitle>Available Tools</CardTitle>
          <CardDescription>
            {tools.length} tool{tools.length !== 1 ? 's' : ''} available
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <div className="divide-y">
            {tools.map((tool) => (
              <button
                key={tool.name}
                onClick={() => handleToolSelect(tool)}
                className={`w-full text-left p-4 hover:bg-muted transition-colors ${
                  selectedTool?.name === tool.name ? 'bg-muted' : ''
                }`}
              >
                <div className="font-medium">{tool.name}</div>
                {tool.description && (
                  <div className="text-sm text-muted-foreground mt-1">
                    {tool.description}
                  </div>
                )}
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card className="lg:col-span-2">
        <CardHeader>
          <CardTitle>
            {selectedTool ? selectedTool.name : 'Select a Tool'}
          </CardTitle>
          {selectedTool?.description && (
            <CardDescription>{selectedTool.description}</CardDescription>
          )}
        </CardHeader>
        <CardContent>
          {selectedTool ? (
            <div className="space-y-4">
              <FormBuilder
                schema={selectedTool.inputSchema}
                onSubmit={handleToolExecute}
                submitLabel={isExecuting ? 'Executing...' : 'Execute'}
              />
              
              {result && (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-sm">
                      {result.isError ? 'Error' : 'Result'}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <pre className="text-xs overflow-auto max-h-96 p-2 bg-muted rounded">
                      {JSON.stringify(result, null, 2)}
                    </pre>
                  </CardContent>
                </Card>
              )}
            </div>
          ) : (
            <div className="text-center text-muted-foreground py-8">
              Select a tool from the list to see its details and execute it
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}