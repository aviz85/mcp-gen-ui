import { McpConnection, McpTool } from '../types'

export async function connectToMcp(connection: McpConnection): Promise<{ tools: McpTool[] }> {
  try {
    const baseUrl = connection.url
    
    // List tools endpoint
    const toolsResponse = await fetch(`${baseUrl}/tools/list`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method: 'tools/list'
      })
    })

    if (!toolsResponse.ok) {
      // Try SSE format for Context7-style servers
      if (connection.transport === 'sse' || connection.url.includes('context7.com')) {
        const sseResponse = await fetch(baseUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json, text/event-stream',
          },
          body: JSON.stringify({
            jsonrpc: '2.0',
            id: 1,
            method: 'tools/list'
          })
        })

        if (sseResponse.ok) {
          const responseText = await sseResponse.text()
          const lines = responseText.split(/\r?\n/)
          const dataLine = lines.find(line => line.startsWith('data: '))
          
          if (dataLine) {
            const jsonStr = dataLine.substring(6)
            const result = JSON.parse(jsonStr)
            
            if (result.result && result.result.tools) {
              const tools: McpTool[] = result.result.tools.map((tool: any) => ({
                name: tool.name,
                description: tool.description || '',
                inputSchema: tool.inputSchema || { type: 'object', properties: {} },
                serverId: connection.id
              }))
              return { tools }
            }
          }
        }
      }
      
      throw new Error(`HTTP ${toolsResponse.status}: ${toolsResponse.statusText}`)
    }

    const toolsData = await toolsResponse.json()
    
    if (toolsData.error) {
      throw new Error(toolsData.error.message || 'Server error')
    }

    const tools: McpTool[] = (toolsData.result?.tools || []).map((tool: any) => ({
      name: tool.name,
      description: tool.description || '',
      inputSchema: tool.inputSchema || { type: 'object', properties: {} },
      serverId: connection.id
    }))

    return { tools }

  } catch (error) {
    console.error('MCP connection error:', error)
    throw error
  }
}

export async function executeMcpTool(
  connection: McpConnection, 
  toolName: string, 
  args: any
): Promise<any> {
  try {
    const baseUrl = connection.url
    
    const response = await fetch(`${baseUrl}/tools/call`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method: 'tools/call',
        params: {
          name: toolName,
          arguments: args
        }
      })
    })

    if (!response.ok) {
      // Try SSE format for Context7-style servers
      if (connection.transport === 'sse' || connection.url.includes('context7.com')) {
        const sseResponse = await fetch(baseUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json, text/event-stream',
          },
          body: JSON.stringify({
            jsonrpc: '2.0',
            id: 1,
            method: 'tools/call',
            params: {
              name: toolName,
              arguments: args
            }
          })
        })

        if (sseResponse.ok) {
          const responseText = await sseResponse.text()
          const lines = responseText.split(/\r?\n/)
          const dataLine = lines.find(line => line.startsWith('data: '))
          
          if (dataLine) {
            const jsonStr = dataLine.substring(6)
            const result = JSON.parse(jsonStr)
            return result.result || result
          }
        }
      }
      
      throw new Error(`HTTP ${response.status}: ${response.statusText}`)
    }

    const data = await response.json()
    
    if (data.error) {
      throw new Error(data.error.message || 'Tool execution failed')
    }

    return data.result || data

  } catch (error) {
    console.error('Tool execution error:', error)
    throw error
  }
}