import React, { useEffect, useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ConnectionForm } from './components/ConnectionForm.js';
import { ServerInfo } from './components/ServerInfo.js';
import { ToolsPanel } from './components/ToolsPanel.js';
import { ResourcesPanel } from './components/ResourcesPanel.js';
import { useMcpStore } from './store/mcp-store.js';
import { useAuthStore } from './store/auth-store.js';

const queryClient = new QueryClient();

function Dashboard() {
  const { isConnected } = useMcpStore();
  const [activeTab, setActiveTab] = useState<'tools' | 'resources'>('tools');

  if (!isConnected) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <ConnectionForm />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto p-4 space-y-4">
        <ServerInfo />
        
        <div className="flex gap-2 border-b">
          <button
            onClick={() => setActiveTab('tools')}
            className={`px-4 py-2 font-medium transition-colors ${
              activeTab === 'tools'
                ? 'border-b-2 border-primary text-primary'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            Tools
          </button>
          <button
            onClick={() => setActiveTab('resources')}
            className={`px-4 py-2 font-medium transition-colors ${
              activeTab === 'resources'
                ? 'border-b-2 border-primary text-primary'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            Resources
          </button>
        </div>

        {activeTab === 'tools' ? <ToolsPanel /> : <ResourcesPanel />}
      </div>
    </div>
  );
}

export function App() {
  const { initialize } = useAuthStore();

  useEffect(() => {
    initialize();
  }, [initialize]);

  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  );
}