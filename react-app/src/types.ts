export interface McpConnection {
  id: string
  name: string
  url: string
  transport: 'http' | 'sse' | 'stdio'
  status: 'connecting' | 'connected' | 'error'
  error?: string
  tools?: McpTool[]
}

export interface McpTool {
  name: string
  description: string
  inputSchema: {
    type: string
    properties: Record<string, any>
    required?: string[]
  }
  serverId: string
}

export interface GeneratedInterface {
  name: string
  description: string
  components: InterfaceComponent[]
  metadata: {
    tools: string[]
    resources: string[]
    serverId: string
  }
}

export interface InterfaceComponent {
  type: 'form' | 'table' | 'display' | 'examples'
  title: string
  description?: string
  fields?: FormField[]
  actions?: ComponentAction[]
  examples?: { name: string; id: string; description: string }[]
  generatedCode?: string // For AI-generated React components
  tools?: string[] // List of tool names this component uses
}

export interface FormField {
  name: string
  label: string
  type: 'text' | 'textarea' | 'number' | 'select'
  required?: boolean
  placeholder?: string
  defaultValue?: any
  help?: string
}

export interface ComponentAction {
  name: string
  label: string
  type: 'button' | 'submit'
  variant?: 'primary' | 'secondary'
  toolName?: string
}