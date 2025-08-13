import { describe, it, expect } from 'vitest';
import { UISpecValidator } from './validator.js';
import type { UISpec, GenerationRequest } from './types.js';

describe('UISpecValidator', () => {
  let validator: UISpecValidator;

  beforeEach(() => {
    validator = new UISpecValidator();
  });

  describe('validate', () => {
    it('should validate a valid UI spec', () => {
      const spec = {
        version: '1.0.0',
        name: 'Test UI',
        description: 'Test description',
        components: [
          {
            type: 'form',
            title: 'Test Form',
            fields: [
              {
                name: 'field1',
                label: 'Field 1',
                type: 'text',
              },
            ],
            actions: [
              {
                name: 'submit',
                label: 'Submit',
                type: 'submit',
              },
            ],
          },
        ],
        metadata: {
          tools: ['tool1'],
          resources: ['resource1'],
          prompts: ['prompt1'],
        },
      };

      expect(() => validator.validate(spec)).not.toThrow();
    });

    it('should throw error for invalid spec', () => {
      const invalidSpec = {
        name: 'Test UI',
        // Missing required fields
      };

      expect(() => validator.validate(invalidSpec)).toThrow();
    });
  });

  describe('validateAgainstMcp', () => {
    const request: GenerationRequest = {
      prompt: 'Test prompt',
      mcpMetadata: {
        tools: [
          { name: 'tool1', inputSchema: {} },
          { name: 'tool2', inputSchema: {} },
        ],
        resources: [
          { uri: 'resource1', name: 'Resource 1' },
          { uri: 'resource2', name: 'Resource 2' },
        ],
        prompts: [
          { name: 'prompt1' },
          { name: 'prompt2' },
        ],
      },
    };

    it('should return no errors for valid references', () => {
      const spec: UISpec = {
        version: '1.0.0',
        name: 'Test UI',
        description: 'Test',
        components: [
          {
            type: 'form',
            title: 'Form',
            actions: [
              {
                name: 'action1',
                label: 'Action 1',
                type: 'button',
                toolName: 'tool1',
              },
            ],
          },
        ],
        metadata: {
          tools: ['tool1'],
          resources: ['resource1'],
          prompts: ['prompt1'],
        },
      };

      const errors = validator.validateAgainstMcp(spec, request);
      expect(errors).toHaveLength(0);
    });

    it('should return errors for invalid tool references', () => {
      const spec: UISpec = {
        version: '1.0.0',
        name: 'Test UI',
        description: 'Test',
        components: [
          {
            type: 'form',
            title: 'Form',
            actions: [
              {
                name: 'action1',
                label: 'Action 1',
                type: 'button',
                toolName: 'invalid-tool',
              },
            ],
          },
        ],
        metadata: {
          tools: ['invalid-tool'],
          resources: [],
          prompts: [],
        },
      };

      const errors = validator.validateAgainstMcp(spec, request);
      expect(errors).toContain('Tool "invalid-tool" is not available in the MCP server');
      expect(errors).toContain('Action "action1" references unavailable tool "invalid-tool"');
    });

    it('should return errors for invalid resource references', () => {
      const spec: UISpec = {
        version: '1.0.0',
        name: 'Test UI',
        description: 'Test',
        components: [],
        metadata: {
          tools: [],
          resources: ['invalid-resource'],
          prompts: [],
        },
      };

      const errors = validator.validateAgainstMcp(spec, request);
      expect(errors).toContain('Resource "invalid-resource" is not available in the MCP server');
    });
  });

  describe('sanitize', () => {
    it('should remove script tags from text content', () => {
      const spec: UISpec = {
        version: '1.0.0',
        name: 'Test UI',
        description: 'Test <script>alert("xss")</script> description',
        components: [
          {
            type: 'form',
            title: 'Form <script>alert("xss")</script>',
            fields: [
              {
                name: 'field1',
                label: 'Label <script>alert("xss")</script>',
                type: 'text',
                placeholder: 'Placeholder <script>alert("xss")</script>',
              },
            ],
            actions: [
              {
                name: 'action1',
                label: 'Button <script>alert("xss")</script>',
                type: 'button',
              },
            ],
          },
        ],
        metadata: {
          tools: [],
          resources: [],
          prompts: [],
        },
      };

      const sanitized = validator.sanitize(spec);
      
      expect(sanitized.description).toBe('Test  description');
      expect(sanitized.components[0].title).toBe('Form ');
      expect(sanitized.components[0].fields![0].label).toBe('Label ');
      expect(sanitized.components[0].fields![0].placeholder).toBe('Placeholder ');
      expect(sanitized.components[0].actions![0].label).toBe('Button ');
    });

    it('should preserve valid content', () => {
      const spec: UISpec = {
        version: '1.0.0',
        name: 'Test UI',
        description: 'Valid description',
        components: [
          {
            type: 'form',
            title: 'Valid Form',
            fields: [
              {
                name: 'field1',
                label: 'Valid Label',
                type: 'text',
              },
            ],
          },
        ],
        metadata: {
          tools: [],
          resources: [],
          prompts: [],
        },
      };

      const sanitized = validator.sanitize(spec);
      expect(sanitized).toEqual(spec);
    });
  });
});