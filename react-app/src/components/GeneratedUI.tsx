import React, { useState } from 'react'
import { GeneratedInterface, FormField, ComponentAction, McpTool } from '../types'
import { AIGeneratedComponent } from './AIGeneratedComponent'

interface GeneratedUIProps {
  interface: GeneratedInterface
  onExecuteTool: (toolName: string, args: any) => Promise<any>
  tools?: McpTool[] // Add tools prop for AI-generated components
}

export function GeneratedUI({ interface: generatedInterface, onExecuteTool, tools = [] }: GeneratedUIProps) {
  const [formData, setFormData] = useState<Record<string, any>>({})
  const [results, setResults] = useState<Record<string, any>>({})
  const [loading, setLoading] = useState<Record<string, boolean>>({})

  const handleFieldChange = (fieldName: string, value: any) => {
    setFormData(prev => ({ ...prev, [fieldName]: value }))
  }

  const handleAction = async (action: ComponentAction, componentIndex: number) => {
    if (!action.toolName) return

    const key = `${componentIndex}_${action.name}`
    setLoading(prev => ({ ...prev, [key]: true }))

    try {
      const result = await onExecuteTool(action.toolName, formData)
      setResults(prev => ({ ...prev, [key]: result }))
    } catch (error) {
      setResults(prev => ({ 
        ...prev, 
        [key]: { error: error instanceof Error ? error.message : 'Unknown error' }
      }))
    } finally {
      setLoading(prev => ({ ...prev, [key]: false }))
    }
  }

  const renderField = (field: FormField) => {
    const value = formData[field.name] || field.defaultValue || ''

    switch (field.type) {
      case 'textarea':
        return (
          <textarea
            className="ui-form-textarea"
            value={value}
            onChange={(e) => handleFieldChange(field.name, e.target.value)}
            placeholder={field.placeholder}
            required={field.required}
          />
        )
      case 'number':
        return (
          <input
            type="number"
            className="ui-form-input"
            value={value}
            onChange={(e) => handleFieldChange(field.name, Number(e.target.value))}
            placeholder={field.placeholder}
            required={field.required}
          />
        )
      case 'select':
        return (
          <select
            className="ui-form-input"
            value={value}
            onChange={(e) => handleFieldChange(field.name, e.target.value)}
            required={field.required}
          >
            <option value="">Select...</option>
            {/* Add options based on field schema */}
          </select>
        )
      default:
        return (
          <input
            type="text"
            className="ui-form-input"
            value={value}
            onChange={(e) => handleFieldChange(field.name, e.target.value)}
            placeholder={field.placeholder}
            required={field.required}
          />
        )
    }
  }

  const renderComponent = (component: any, index: number) => {
    switch (component.type) {
      case 'form':
        return (
          <div key={index} className="ui-component">
            <div className="ui-component-header">
              <div className="ui-component-title">{component.title}</div>
              {component.description && (
                <div className="ui-component-description">{component.description}</div>
              )}
            </div>
            <div className="ui-component-content">
              <div className="ui-form">
                {component.fields?.map((field: FormField) => (
                  <div key={field.name} className="ui-form-group">
                    <label className="ui-form-label">{field.label}</label>
                    {renderField(field)}
                    {field.help && <div className="ui-form-help">{field.help}</div>}
                  </div>
                ))}
                
                {component.actions && (
                  <div className="ui-actions">
                    {component.actions.map((action: ComponentAction, actionIndex: number) => {
                      const key = `${index}_${action.name}`
                      const isLoading = loading[key]
                      
                      return (
                        <button
                          key={actionIndex}
                          className={`btn ${action.variant === 'primary' ? 'btn-primary' : 'btn-secondary'}`}
                          onClick={() => handleAction(action, index)}
                          disabled={isLoading}
                        >
                          {isLoading ? (
                            <>
                              <span className="spinner"></span>
                              Loading...
                            </>
                          ) : (
                            action.label
                          )}
                        </button>
                      )
                    })}
                  </div>
                )}

                {/* Show results */}
                {component.actions?.map((action: ComponentAction, actionIndex: number) => {
                  const key = `${index}_${action.name}`
                  const result = results[key]
                  
                  if (!result) return null

                  return (
                    <div key={`result_${actionIndex}`} className="results-display">
                      {result.error ? (
                        <div className="status-message error">
                          Error: {result.error}
                        </div>
                      ) : (
                        <pre>{JSON.stringify(result, null, 2)}</pre>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        )

      case 'table':
        return (
          <div key={index} className="ui-component">
            <div className="ui-component-header">
              <div className="ui-component-title">{component.title}</div>
              {component.description && (
                <div className="ui-component-description">{component.description}</div>
              )}
            </div>
            <div className="ui-component-content">
              <table className="ui-table">
                <thead>
                  <tr>
                    {component.columns?.map((col: any) => (
                      <th key={col.key}>{col.label}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {component.data?.map((row: any, rowIndex: number) => (
                    <tr key={rowIndex}>
                      {component.columns?.map((col: any) => (
                        <td key={col.key}>{row[col.key]}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )

      case 'examples':
        return (
          <div key={index} className="ui-component">
            <div className="ui-component-header">
              <div className="ui-component-title">{component.title}</div>
              {component.description && (
                <div className="ui-component-description">{component.description}</div>
              )}
            </div>
            <div className="ui-component-content">
              <div className="examples-grid">
                {component.examples?.map((example: any, exampleIndex: number) => (
                  <div 
                    key={exampleIndex} 
                    className="example-card"
                    onClick={() => setFormData(example.data || {})}
                  >
                    <h4>{example.name}</h4>
                    <p>{example.description}</p>
                    <code>Click to use</code>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )

      case 'display':
      default:
        // Check if this is an AI-generated component
        if (component.generatedCode) {
          return (
            <div key={index} className="ui-component">
              <div className="ui-component-header">
                <div className="ui-component-title">{component.title}</div>
                {component.description && (
                  <div className="ui-component-description">{component.description}</div>
                )}
              </div>
              <div className="ui-component-content">
                <AIGeneratedComponent
                  generatedCode={component.generatedCode}
                  tools={tools}
                  onExecuteTool={onExecuteTool}
                />
              </div>
            </div>
          )
        }

        return (
          <div key={index} className="ui-component">
            <div className="ui-component-header">
              <div className="ui-component-title">{component.title}</div>
              {component.description && (
                <div className="ui-component-description">{component.description}</div>
              )}
            </div>
            <div className="ui-component-content">
              <div className="results-display">
                {JSON.stringify(component.data || {}, null, 2)}
              </div>
            </div>
          </div>
        )
    }
  }

  return (
    <div className="generated-ui">
      <div className="status-message info">
        <strong>{generatedInterface.name}</strong> - {generatedInterface.description}
      </div>
      
      {generatedInterface.components.map((component, index) => 
        renderComponent(component, index)
      )}
    </div>
  )
}