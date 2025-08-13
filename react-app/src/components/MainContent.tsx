import React, { useState } from 'react'
import { McpConnection, GeneratedInterface } from '../types'
import { GeneratedUI } from './GeneratedUI'

interface MainContentProps {
  connections: McpConnection[]
  selectedConnection: string
  onConnectionChange: (connectionId: string) => void
  onGenerateInterface: (prompt: string) => void
  generatedInterface: GeneratedInterface | null
  isGenerating: boolean
  onExecuteTool: (toolName: string, args: any) => Promise<any>
  tools?: any[] // Add tools prop
}

export function MainContent({
  connections,
  selectedConnection,
  onConnectionChange,
  onGenerateInterface,
  generatedInterface,
  isGenerating,
  onExecuteTool,
  tools = []
}: MainContentProps) {
  const [prompt, setPrompt] = useState('')
  const [activeTab, setActiveTab] = useState<'interface' | 'code'>('interface')

  const connectedServers = connections.filter(c => c.status === 'connected')

  const handleGenerate = () => {
    if (prompt.trim() && selectedConnection) {
      onGenerateInterface(prompt.trim())
    }
  }

  const examplePrompts = [
    {
      title: 'Task Dashboard',
      description: 'Create a clean interface for managing tasks',
      prompt: 'Create a task management dashboard with forms to add, list, and complete tasks'
    },
    {
      title: 'Data Explorer',
      description: 'Build an interface to explore and query data',
      prompt: 'Build a data exploration interface with search and filtering capabilities'
    },
    {
      title: 'Content Manager',
      description: 'Design a content management interface',
      prompt: 'Design a content management system with creation, editing, and publishing features'
    }
  ]

  return (
    <div className="main-content">
      <div className="content-header">
        <h1 className="content-title">AI Interface Generator</h1>
        <p className="content-subtitle">
          Generate custom interfaces based on MCP server capabilities
        </p>
      </div>

      <div className="content-body">
        <div className="generation-panel">
          <h3>Generate Interface</h3>
          
          <div className="generation-controls">
            <div className="form-group server-select">
              <label className="form-label">MCP Server</label>
              <select
                className="form-select"
                value={selectedConnection}
                onChange={(e) => onConnectionChange(e.target.value)}
              >
                <option value="">Select a server</option>
                {connectedServers.map(conn => (
                  <option key={conn.id} value={conn.id}>
                    {conn.name} ({conn.tools?.length || 0} tools)
                  </option>
                ))}
              </select>
            </div>
          </div>

          <textarea
            className="prompt-textarea"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Describe the interface you want to create... e.g., 'Create a task management dashboard with forms to add, edit, and delete tasks'"
          />

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <button
              className="btn btn-primary"
              onClick={handleGenerate}
              disabled={!selectedConnection || !prompt.trim() || isGenerating}
            >
              {isGenerating ? (
                <>
                  <span className="spinner"></span>
                  Generating...
                </>
              ) : (
                'Generate Interface'
              )}
            </button>
          </div>

          <div className="examples-grid">
            {examplePrompts.map((example, idx) => (
              <div 
                key={idx} 
                className="example-card"
                onClick={() => setPrompt(example.prompt)}
              >
                <h4>{example.title}</h4>
                <p>{example.description}</p>
                <code>Click to use</code>
              </div>
            ))}
          </div>
        </div>

        <div className="preview-panel">
          <div className="preview-header">
            <div className="preview-tabs">
              <button
                className={`preview-tab ${activeTab === 'interface' ? 'active' : ''}`}
                onClick={() => setActiveTab('interface')}
              >
                Interface
              </button>
              <button
                className={`preview-tab ${activeTab === 'code' ? 'active' : ''}`}
                onClick={() => setActiveTab('code')}
              >
                Generated Code
              </button>
            </div>
          </div>

          <div className="preview-content">
            {isGenerating ? (
              <div className="preview-placeholder">
                <div className="spinner" style={{ width: '32px', height: '32px', marginBottom: '16px' }}></div>
                <h3>Generating interface...</h3>
                <p>This may take a few moments</p>
              </div>
            ) : generatedInterface ? (
              activeTab === 'interface' ? (
                <GeneratedUI 
                  interface={generatedInterface} 
                  onExecuteTool={onExecuteTool}
                  tools={tools.filter(t => selectedConnection && t.serverId === selectedConnection)}
                />
              ) : (
                <div className="results-display">
                  {JSON.stringify(generatedInterface, null, 2)}
                </div>
              )
            ) : (
              <div className="preview-placeholder">
                <h3>No interface generated yet</h3>
                <p>Select a server and enter a prompt to generate a custom interface</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}