import { z } from 'zod';

export const ComponentTypeSchema = z.enum([
  'form',
  'table',
  'chart',
  'dashboard',
  'detail',
  'list',
  'wizard',
  'custom',
]);

export type ComponentType = z.infer<typeof ComponentTypeSchema>;

export const UIFieldSchema = z.object({
  name: z.string(),
  label: z.string(),
  type: z.enum(['text', 'number', 'boolean', 'date', 'select', 'textarea', 'file']),
  required: z.boolean().optional(),
  placeholder: z.string().optional(),
  defaultValue: z.any().optional(),
  options: z.array(z.object({
    label: z.string(),
    value: z.any(),
  })).optional(),
  validation: z.object({
    min: z.number().optional(),
    max: z.number().optional(),
    minLength: z.number().optional(),
    maxLength: z.number().optional(),
    pattern: z.string().optional(),
  }).optional(),
});

export type UIField = z.infer<typeof UIFieldSchema>;

export const UIActionSchema = z.object({
  name: z.string(),
  label: z.string(),
  type: z.enum(['submit', 'button', 'link']),
  variant: z.enum(['primary', 'secondary', 'destructive', 'outline', 'ghost']).optional(),
  toolName: z.string().optional(),
  resourceUri: z.string().optional(),
  promptName: z.string().optional(),
  confirmation: z.object({
    title: z.string(),
    message: z.string(),
  }).optional(),
});

export type UIAction = z.infer<typeof UIActionSchema>;

export const UIComponentSchema = z.object({
  type: ComponentTypeSchema,
  title: z.string(),
  description: z.string().optional(),
  fields: z.array(UIFieldSchema).optional(),
  actions: z.array(UIActionSchema).optional(),
  layout: z.enum(['vertical', 'horizontal', 'grid']).optional(),
  columns: z.number().optional(),
  data: z.any().optional(),
  children: z.array(z.lazy(() => UIComponentSchema)).optional(),
});

export type UIComponent = z.infer<typeof UIComponentSchema>;

export const UISpecSchema = z.object({
  version: z.string(),
  name: z.string(),
  description: z.string(),
  components: z.array(UIComponentSchema),
  theme: z.object({
    primaryColor: z.string().optional(),
    darkMode: z.boolean().optional(),
    fontFamily: z.string().optional(),
  }).optional(),
  metadata: z.object({
    tools: z.array(z.string()),
    resources: z.array(z.string()),
    prompts: z.array(z.string()),
  }),
});

export type UISpec = z.infer<typeof UISpecSchema>;

export interface GenerationRequest {
  prompt: string;
  mcpMetadata: {
    tools: Array<{
      name: string;
      description?: string;
      inputSchema: any;
    }>;
    resources: Array<{
      uri: string;
      name: string;
      description?: string;
    }>;
    prompts: Array<{
      name: string;
      description?: string;
    }>;
  };
  preferences?: {
    componentType?: ComponentType;
    theme?: UISpec['theme'];
  };
}

export interface GenerationResult {
  spec: UISpec;
  code: string;
  preview?: string;
}