import React, { useState } from 'react';
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Input, Label, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@mcp-gen-ui/ui-kit';
import { useMcpStore } from '@/store/mcp-store.js';
import type { McpConnectionConfig, TransportType } from '@mcp-gen-ui/mcp-client';

export function ConnectionForm() {
  const { connect, isConnecting, error } = useMcpStore();
  const [config, setConfig] = useState<McpConnectionConfig>({
    transport: 'streamable-http',
    url: '',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await connect(config);
    } catch (err) {
      console.error('Connection failed:', err);
    }
  };

  const handleTransportChange = (value: TransportType) => {
    setConfig((prev) => ({
      ...prev,
      transport: value,
      url: value === 'stdio' ? undefined : prev.url,
      command: value === 'stdio' ? '' : undefined,
    }));
  };

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle>Connect to MCP Server</CardTitle>
        <CardDescription>
          Choose a transport type and provide connection details
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="transport">Transport Type</Label>
            <Select
              value={config.transport}
              onValueChange={handleTransportChange}
            >
              <SelectTrigger id="transport">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="streamable-http">Streamable HTTP</SelectItem>
                <SelectItem value="sse">Server-Sent Events</SelectItem>
                <SelectItem value="stdio">Standard I/O</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {config.transport === 'stdio' ? (
            <>
              <div className="space-y-2">
                <Label htmlFor="command">Command</Label>
                <Input
                  id="command"
                  type="text"
                  placeholder="node server.js"
                  value={config.command || ''}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      command: e.target.value,
                    }))
                  }
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="args">Arguments (optional)</Label>
                <Input
                  id="args"
                  type="text"
                  placeholder="--port 3000"
                  value={config.args?.join(' ') || ''}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      args: e.target.value ? e.target.value.split(' ') : undefined,
                    }))
                  }
                />
              </div>
            </>
          ) : (
            <div className="space-y-2">
              <Label htmlFor="url">Server URL</Label>
              <Input
                id="url"
                type="url"
                placeholder="http://localhost:3000"
                value={config.url || ''}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    url: e.target.value,
                  }))
                }
                required
              />
            </div>
          )}

          {error && (
            <div className="text-sm text-red-500">
              {error}
            </div>
          )}

          <Button type="submit" className="w-full" disabled={isConnecting}>
            {isConnecting ? 'Connecting...' : 'Connect'}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}