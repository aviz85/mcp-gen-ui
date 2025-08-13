import React, { useState, useEffect } from 'react'
import { Header } from './components/Header'
import { Sidebar } from './components/Sidebar'
import { MainContent } from './components/MainContent'
import { McpConnection, McpTool, GeneratedInterface } from './types'
import { connectToMcp, executeMcpTool } from './services/mcpService'
import { generateInterface } from './services/aiService'
import './styles/global.css'

function App() {
  const [connections, setConnections] = useState<McpConnection[]>([])
  const [tools, setTools] = useState<McpTool[]>([])
  const [selectedConnection, setSelectedConnection] = useState<string>('')
  const [generatedInterface, setGeneratedInterface] = useState<GeneratedInterface | null>(null)
  const [isGenerating, setIsGenerating] = useState(false)

  useEffect(() => {
    // Auto-connect to default servers
    setTimeout(() => {
      handleAddConnection({
        id: 'local',
        name: 'Local Reference Server',
        url: 'http://localhost:3003',
        transport: 'http' as const,
        status: 'connecting' as const
      })

      handleAddConnection({
        id: 'context7',
        name: 'Context7 Documentation',
        url: 'https://mcp.context7.com/mcp',
        transport: 'sse' as const,
        status: 'connecting' as const
      })
    }, 1000)
  }, [])

  const handleAddConnection = async (connection: McpConnection) => {
    setConnections(prev => [...prev.filter(c => c.id !== connection.id), connection])
    
    try {
      const result = await connectToMcp(connection)
      setConnections(prev => prev.map(c => 
        c.id === connection.id 
          ? { ...c, status: 'connected' as const, tools: result.tools }
          : c
      ))
      
      // Update tools list
      setTools(prev => {
        const otherTools = prev.filter(t => t.serverId !== connection.id)
        const newTools = result.tools.map(tool => ({ ...tool, serverId: connection.id }))
        return [...otherTools, ...newTools]
      })
    } catch (error) {
      setConnections(prev => prev.map(c => 
        c.id === connection.id 
          ? { ...c, status: 'error' as const, error: error instanceof Error ? error.message : 'Unknown error' }
          : c
      ))
    }
  }

  const handleDisconnect = (connectionId: string) => {
    setConnections(prev => prev.filter(c => c.id !== connectionId))
    setTools(prev => prev.filter(t => t.serverId !== connectionId))
    if (selectedConnection === connectionId) {
      setSelectedConnection('')
    }
  }

  const handleGenerateInterface = async (prompt: string) => {
    if (!selectedConnection || !prompt.trim()) return

    const connection = connections.find(c => c.id === selectedConnection)
    if (!connection || connection.status !== 'connected') return

    setIsGenerating(true)
    try {
      const serverTools = tools.filter(t => t.serverId === selectedConnection)
      const result = await generateInterface(prompt, serverTools, connection)
      setGeneratedInterface(result)
    } catch (error) {
      console.error('Failed to generate interface:', error)
    } finally {
      setIsGenerating(false)
    }
  }

  const handleExecuteTool = async (toolName: string, args: any) => {
    const connection = connections.find(c => c.id === selectedConnection)
    if (!connection) return

    try {
      const result = await executeMcpTool(connection, toolName, args)
      return result
    } catch (error) {
      console.error('Tool execution failed:', error)
      throw error
    }
  }

  return (
    <div className="app">
      <Header />
      <div className="app-layout">
        <Sidebar
          connections={connections}
          tools={tools}
          onAddConnection={handleAddConnection}
          onDisconnect={handleDisconnect}
        />
        <MainContent
          connections={connections}
          selectedConnection={selectedConnection}
          onConnectionChange={setSelectedConnection}
          onGenerateInterface={handleGenerateInterface}
          generatedInterface={generatedInterface}
          isGenerating={isGenerating}
          onExecuteTool={handleExecuteTool}
          tools={tools}
        />
      </div>
    </div>
  )
}

export default App