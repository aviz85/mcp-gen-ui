import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@mcp-gen-ui/ui-kit';

interface PreviewMessage {
  type: 'load' | 'update' | 'execute';
  code?: string;
  spec?: any;
  action?: {
    type: string;
    tool?: string;
    resource?: string;
    data?: any;
  };
}

export function PreviewApp() {
  const [Component, setComponent] = useState<React.ComponentType | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [spec, setSpec] = useState<any>(null);

  useEffect(() => {
    const handleMessage = async (event: MessageEvent<PreviewMessage>) => {
      // Validate origin for security
      if (event.origin !== window.location.origin) {
        console.warn('Ignoring message from untrusted origin:', event.origin);
        return;
      }

      const { type, code, spec: newSpec, action } = event.data;

      switch (type) {
        case 'load':
        case 'update':
          if (code) {
            try {
              // Create a sandboxed evaluation context
              const AsyncFunction = Object.getPrototypeOf(async function(){}).constructor;
              const moduleExports: any = {};
              
              // Inject safe dependencies
              const safeContext = {
                React,
                exports: moduleExports,
                require: (module: string) => {
                  // Only allow specific modules
                  const allowedModules: Record<string, any> = {
                    'react': React,
                    '@mcp-gen-ui/ui-kit': require('@mcp-gen-ui/ui-kit'),
                  };
                  
                  if (!(module in allowedModules)) {
                    throw new Error(`Module not allowed: ${module}`);
                  }
                  
                  return allowedModules[module];
                },
              };

              // Evaluate the code
              const fn = new AsyncFunction(...Object.keys(safeContext), code);
              await fn(...Object.values(safeContext));
              
              // Get the exported component
              const ExportedComponent = moduleExports.default || moduleExports.Component;
              
              if (ExportedComponent) {
                setComponent(() => ExportedComponent);
                setError(null);
              } else {
                throw new Error('No component exported');
              }
            } catch (err: any) {
              setError(err.message || 'Failed to load component');
              setComponent(null);
            }
          }
          
          if (newSpec) {
            setSpec(newSpec);
          }
          break;

        case 'execute':
          // Send action back to parent for execution
          window.parent.postMessage({
            type: 'action',
            action,
          }, window.location.origin);
          break;
      }
    };

    window.addEventListener('message', handleMessage);
    
    // Signal that preview is ready
    window.parent.postMessage({ type: 'ready' }, window.location.origin);

    return () => {
      window.removeEventListener('message', handleMessage);
    };
  }, []);

  if (error) {
    return (
      <div className="min-h-screen bg-background p-4">
        <Card className="border-red-500">
          <CardHeader>
            <CardTitle className="text-red-500">Preview Error</CardTitle>
          </CardHeader>
          <CardContent>
            <pre className="text-sm text-red-500 whitespace-pre-wrap">
              {error}
            </pre>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!Component) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Card>
          <CardContent className="p-8">
            <div className="text-center text-muted-foreground">
              Waiting for component...
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-4">
      <Component />
    </div>
  );
}