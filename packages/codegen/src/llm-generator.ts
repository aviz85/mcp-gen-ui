import OpenAI from 'openai';
import type { GenerationRequest, GenerationResult, UISpec } from './types.js';
import { UISpecValidator } from './validator.js';
import { ReactCodeGenerator } from './generator.js';

export class LLMUIGenerator {
  private openai: OpenAI;
  private validator: UISpecValidator;
  private codeGenerator: ReactCodeGenerator;

  constructor(apiKey: string) {
    this.openai = new OpenAI({ apiKey });
    this.validator = new UISpecValidator();
    this.codeGenerator = new ReactCodeGenerator();
  }

  async generate(request: GenerationRequest): Promise<GenerationResult> {
    const systemPrompt = this.createSystemPrompt(request);
    const userPrompt = request.prompt;

    const completion = await this.openai.chat.completions.create({
      model: 'gpt-4-turbo-preview',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      response_format: { type: 'json_object' },
      temperature: 0.7,
      max_tokens: 4000,
    });

    const responseText = completion.choices[0]?.message?.content;
    if (!responseText) {
      throw new Error('No response from LLM');
    }

    let spec: UISpec;
    try {
      const parsed = JSON.parse(responseText);
      spec = this.validator.validate(parsed);
    } catch (error) {
      throw new Error(`Invalid UI spec generated: ${error}`);
    }

    // Validate against MCP metadata
    const validationErrors = this.validator.validateAgainstMcp(spec, request);
    if (validationErrors.length > 0) {
      throw new Error(`UI spec validation failed: ${validationErrors.join(', ')}`);
    }

    // Sanitize the spec
    spec = this.validator.sanitize(spec);

    // Generate React code
    const code = await this.codeGenerator.generate(spec);

    return {
      spec,
      code,
    };
  }

  private createSystemPrompt(request: GenerationRequest): string {
    return `You are an expert UI generator for MCP (Model Context Protocol) applications.
Your task is to generate a UI specification based on the user's requirements and the available MCP server capabilities.

Available MCP Tools:
${JSON.stringify(request.mcpMetadata.tools, null, 2)}

Available MCP Resources:
${JSON.stringify(request.mcpMetadata.resources, null, 2)}

Available MCP Prompts:
${JSON.stringify(request.mcpMetadata.prompts, null, 2)}

You must generate a valid UI specification that:
1. Only references tools, resources, and prompts that are available in the MCP server
2. Follows the UISpec schema exactly
3. Creates a functional and user-friendly interface
4. Maps user interactions to appropriate MCP operations

The UI specification must be a valid JSON object with this structure:
{
  "version": "1.0.0",
  "name": "string",
  "description": "string",
  "components": [
    {
      "type": "form|table|chart|dashboard|detail|list|wizard|custom",
      "title": "string",
      "description": "string (optional)",
      "fields": [
        {
          "name": "string",
          "label": "string",
          "type": "text|number|boolean|date|select|textarea|file",
          "required": boolean (optional),
          "placeholder": "string (optional)",
          "defaultValue": any (optional),
          "options": [{"label": "string", "value": any}] (optional for select type)
        }
      ],
      "actions": [
        {
          "name": "string",
          "label": "string",
          "type": "submit|button|link",
          "variant": "primary|secondary|destructive|outline|ghost" (optional),
          "toolName": "string (must be from available tools)" (optional),
          "resourceUri": "string (must be from available resources)" (optional),
          "promptName": "string (must be from available prompts)" (optional)
        }
      ],
      "layout": "vertical|horizontal|grid" (optional),
      "columns": number (optional),
      "children": [...nested components] (optional)
    }
  ],
  "theme": {
    "primaryColor": "string" (optional),
    "darkMode": boolean (optional),
    "fontFamily": "string" (optional)
  },
  "metadata": {
    "tools": ["array of tool names used"],
    "resources": ["array of resource URIs used"],
    "prompts": ["array of prompt names used"]
  }
}

Important rules:
- Only use tools, resources, and prompts that exist in the provided MCP metadata
- Ensure all field names in forms match the expected input schema of the tools
- Create intuitive and accessible user interfaces
- Use appropriate component types for the data and interactions`;
  }
}