import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, Button } from '@mcp-gen-ui/ui-kit';
import { useMcpStore } from '@/store/mcp-store.js';
import { CheckCircle, XCircle, Server, Tool, FileText, MessageSquare, Activity } from 'lucide-react';

export function ServerInfo() {
  const { serverInfo, isConnected, disconnect, tools, resources, prompts } = useMcpStore();

  if (!isConnected || !serverInfo) {
    return null;
  }

  const capabilities = [
    { name: 'Tools', enabled: serverInfo.capabilities?.tools, icon: Tool, count: tools.length },
    { name: 'Resources', enabled: serverInfo.capabilities?.resources, icon: FileText, count: resources.length },
    { name: 'Prompts', enabled: serverInfo.capabilities?.prompts, icon: MessageSquare, count: prompts.length },
    { name: 'Logging', enabled: serverInfo.capabilities?.logging, icon: Activity },
  ];

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Server className="h-5 w-5" />
            <CardTitle>{serverInfo.name}</CardTitle>
          </div>
          <Button variant="outline" size="sm" onClick={disconnect}>
            Disconnect
          </Button>
        </div>
        <CardDescription>
          Version {serverInfo.version} • Protocol {serverInfo.protocolVersion}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {capabilities.map((cap) => {
            const Icon = cap.icon;
            return (
              <div key={cap.name} className="flex items-center gap-2">
                <Icon className="h-4 w-4 text-muted-foreground" />
                <div className="flex-1">
                  <div className="text-sm font-medium">{cap.name}</div>
                  {cap.count !== undefined && (
                    <div className="text-xs text-muted-foreground">
                      {cap.count} available
                    </div>
                  )}
                </div>
                {cap.enabled ? (
                  <CheckCircle className="h-4 w-4 text-green-500" />
                ) : (
                  <XCircle className="h-4 w-4 text-muted-foreground" />
                )}
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}