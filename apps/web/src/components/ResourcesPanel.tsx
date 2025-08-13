import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, Button } from '@mcp-gen-ui/ui-kit';
import { useMcpStore } from '@/store/mcp-store.js';
import type { McpResource, McpResourceContent } from '@mcp-gen-ui/mcp-client';

export function ResourcesPanel() {
  const { resources, readResource } = useMcpStore();
  const [selectedResource, setSelectedResource] = useState<McpResource | null>(null);
  const [content, setContent] = useState<McpResourceContent | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleResourceSelect = async (resource: McpResource) => {
    setSelectedResource(resource);
    setContent(null);
    setError(null);
    setIsLoading(true);
    
    try {
      const data = await readResource(resource.uri);
      setContent(data);
    } catch (err: any) {
      setError(err.message || 'Failed to read resource');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      <Card className="lg:col-span-1">
        <CardHeader>
          <CardTitle>Available Resources</CardTitle>
          <CardDescription>
            {resources.length} resource{resources.length !== 1 ? 's' : ''} available
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <div className="divide-y">
            {resources.map((resource) => (
              <button
                key={resource.uri}
                onClick={() => handleResourceSelect(resource)}
                className={`w-full text-left p-4 hover:bg-muted transition-colors ${
                  selectedResource?.uri === resource.uri ? 'bg-muted' : ''
                }`}
              >
                <div className="font-medium">{resource.name}</div>
                <div className="text-xs text-muted-foreground mt-1">
                  {resource.uri}
                </div>
                {resource.description && (
                  <div className="text-sm text-muted-foreground mt-1">
                    {resource.description}
                  </div>
                )}
                {resource.mimeType && (
                  <div className="text-xs text-muted-foreground mt-1">
                    Type: {resource.mimeType}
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
            {selectedResource ? selectedResource.name : 'Select a Resource'}
          </CardTitle>
          {selectedResource && (
            <CardDescription>{selectedResource.uri}</CardDescription>
          )}
        </CardHeader>
        <CardContent>
          {selectedResource ? (
            <div className="space-y-4">
              {isLoading && (
                <div className="text-center py-8 text-muted-foreground">
                  Loading resource content...
                </div>
              )}
              
              {error && (
                <Card className="border-red-500">
                  <CardHeader>
                    <CardTitle className="text-sm text-red-500">Error</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm">{error}</p>
                  </CardContent>
                </Card>
              )}
              
              {content && (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-sm">Content</CardTitle>
                    {content.mimeType && (
                      <CardDescription>Type: {content.mimeType}</CardDescription>
                    )}
                  </CardHeader>
                  <CardContent>
                    {content.text ? (
                      <pre className="text-xs overflow-auto max-h-96 p-2 bg-muted rounded">
                        {content.text}
                      </pre>
                    ) : content.blob ? (
                      <div className="text-sm text-muted-foreground">
                        Binary content ({content.blob.length} bytes)
                      </div>
                    ) : (
                      <div className="text-sm text-muted-foreground">
                        No content available
                      </div>
                    )}
                  </CardContent>
                </Card>
              )}
            </div>
          ) : (
            <div className="text-center text-muted-foreground py-8">
              Select a resource from the list to view its content
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}