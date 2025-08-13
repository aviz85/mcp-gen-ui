import React, { useState } from 'react'
import { McpConnection, McpTool } from '../types'

interface SidebarProps {
  connections: McpConnection[]
  tools: McpTool[]
  onAddConnection: (connection: McpConnection) => void
  onDisconnect: (connectionId: string) => void
}

export function Sidebar({ connections, tools, onAddConnection, onDisconnect }: SidebarProps) {
  const [showForm, setShowForm] = useState(false)
  const [formData, setFormData] = useState({
    name: '',
    url: '',
    transport: 'http' as 'http' | 'sse' | 'stdio'
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (formData.name && formData.url) {
      onAddConnection({
        id: `conn_${Date.now()}`,
        name: formData.name,
        url: formData.url,
        transport: formData.transport,
        status: 'connecting'
      })
      setFormData({ name: '', url: '', transport: 'http' })
      setShowForm(false)
    }
  }

  const getStatusText = (status: string) => {
    switch (status) {
      case 'connected': return 'Connected'
      case 'connecting': return 'Connecting...'
      case 'error': return 'Error'
      default: return 'Unknown'
    }
  }

  return (
    <div className="sidebar">
      <div className="sidebar-section">
        <div className="sidebar-section-title">MCP Connections</div>
        
        {!showForm ? (
          <button 
            className="btn btn-primary"
            onClick={() => setShowForm(true)}
          >
            Add Connection
          </button>
        ) : (
          <form onSubmit={handleSubmit} className="connection-form">
            <div className="form-group">
              <label className="form-label">Name</label>
              <input
                type="text"
                className="form-input"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Server name"
                required
              />
            </div>
            
            <div className="form-group">
              <label className="form-label">URL</label>
              <input
                type="text"
                className="form-input"
                value={formData.url}
                onChange={(e) => setFormData({ ...formData, url: e.target.value })}
                placeholder="http://localhost:3000"
                required
              />
            </div>
            
            <div className="form-group">
              <label className="form-label">Transport</label>
              <select
                className="form-select"
                value={formData.transport}
                onChange={(e) => setFormData({ ...formData, transport: e.target.value as any })}
              >
                <option value="http">HTTP</option>
                <option value="sse">SSE</option>
                <option value="stdio">Stdio</option>
              </select>
            </div>
            
            <div style={{ display: 'flex', gap: '8px' }}>
              <button type="submit" className="btn btn-primary btn-sm">Connect</button>
              <button 
                type="button" 
                className="btn btn-secondary btn-sm"
                onClick={() => setShowForm(false)}
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        <div className="connections-list">
          {connections.map(conn => (
            <div key={conn.id} className="connection-item">
              <div className="connection-info">
                <div className="connection-name">{conn.name}</div>
                <div className="connection-url">{conn.url}</div>
                <div className="connection-status">
                  <span className={`status-dot ${conn.status}`}></span>
                  {getStatusText(conn.status)}
                  {conn.error && ` - ${conn.error}`}
                </div>
              </div>
              <button 
                className="btn btn-danger btn-sm"
                onClick={() => onDisconnect(conn.id)}
              >
                ×
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className="sidebar-section">
        <div className="sidebar-section-title">Available Tools ({tools.length})</div>
        <div className="tools-list">
          {tools.map(tool => (
            <div key={`${tool.serverId}_${tool.name}`} className="tool-item">
              <div className="tool-name">{tool.name}</div>
              <div className="tool-description">{tool.description}</div>
              <div className="tool-server">
                {connections.find(c => c.id === tool.serverId)?.name}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}