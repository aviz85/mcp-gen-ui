import { UISpecSchema, type UISpec, type GenerationRequest } from './types.js';

export class UISpecValidator {
  validate(spec: unknown): UISpec {
    return UISpecSchema.parse(spec);
  }

  validateAgainstMcp(spec: UISpec, request: GenerationRequest): string[] {
    const errors: string[] = [];
    const availableTools = new Set(request.mcpMetadata.tools.map(t => t.name));
    const availableResources = new Set(request.mcpMetadata.resources.map(r => r.uri));
    const availablePrompts = new Set(request.mcpMetadata.prompts.map(p => p.name));

    // Check metadata
    for (const tool of spec.metadata.tools) {
      if (!availableTools.has(tool)) {
        errors.push(`Tool "${tool}" is not available in the MCP server`);
      }
    }

    for (const resource of spec.metadata.resources) {
      if (!availableResources.has(resource)) {
        errors.push(`Resource "${resource}" is not available in the MCP server`);
      }
    }

    for (const prompt of spec.metadata.prompts) {
      if (!availablePrompts.has(prompt)) {
        errors.push(`Prompt "${prompt}" is not available in the MCP server`);
      }
    }

    // Check components
    const checkComponent = (component: UISpec['components'][0]) => {
      component.actions?.forEach(action => {
        if (action.toolName && !availableTools.has(action.toolName)) {
          errors.push(`Action "${action.name}" references unavailable tool "${action.toolName}"`);
        }
        if (action.resourceUri && !availableResources.has(action.resourceUri)) {
          errors.push(`Action "${action.name}" references unavailable resource "${action.resourceUri}"`);
        }
        if (action.promptName && !availablePrompts.has(action.promptName)) {
          errors.push(`Action "${action.name}" references unavailable prompt "${action.promptName}"`);
        }
      });

      component.children?.forEach(checkComponent);
    };

    spec.components.forEach(checkComponent);

    return errors;
  }

  sanitize(spec: UISpec): UISpec {
    // Remove any potentially dangerous patterns
    const sanitized = JSON.parse(JSON.stringify(spec));
    
    const sanitizeComponent = (component: any) => {
      // Remove script-like content from descriptions and labels
      if (component.description) {
        component.description = component.description.replace(/<script[^>]*>.*?<\/script>/gi, '');
      }
      if (component.title) {
        component.title = component.title.replace(/<script[^>]*>.*?<\/script>/gi, '');
      }
      
      component.fields?.forEach((field: any) => {
        if (field.label) {
          field.label = field.label.replace(/<script[^>]*>.*?<\/script>/gi, '');
        }
        if (field.placeholder) {
          field.placeholder = field.placeholder.replace(/<script[^>]*>.*?<\/script>/gi, '');
        }
      });

      component.actions?.forEach((action: any) => {
        if (action.label) {
          action.label = action.label.replace(/<script[^>]*>.*?<\/script>/gi, '');
        }
      });

      component.children?.forEach(sanitizeComponent);
    };

    sanitized.components.forEach(sanitizeComponent);
    
    return sanitized;
  }
}