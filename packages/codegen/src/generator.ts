import * as babel from '@babel/parser';
import generate from '@babel/generator';
import traverse from '@babel/traverse';
import * as t from '@babel/types';
import prettier from 'prettier';
import type { UISpec, UIComponent, UIField, UIAction } from './types.js';

export class ReactCodeGenerator {
  async generate(spec: UISpec): Promise<string> {
    const imports = this.generateImports(spec);
    const component = this.generateMainComponent(spec);
    
    const code = `
${imports}

${component}
`;

    return this.formatCode(code);
  }

  private generateImports(spec: UISpec): string {
    const imports = [
      `import React, { useState, useEffect } from 'react';`,
      `import { Button, Card, CardContent, CardHeader, CardTitle, Input, Label, Select, SelectContent, SelectItem, SelectTrigger, SelectValue, Textarea, Checkbox } from '@mcp-gen-ui/ui-kit';`,
    ];

    const hasForm = spec.components.some(c => c.type === 'form' || c.fields);
    if (hasForm) {
      imports.push(`import { useForm } from 'react-hook-form';`);
    }

    const hasTable = spec.components.some(c => c.type === 'table');
    if (hasTable) {
      imports.push(`import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@mcp-gen-ui/ui-kit';`);
    }

    return imports.join('\\n');
  }

  private generateMainComponent(spec: UISpec): string {
    const componentName = this.toPascalCase(spec.name);
    
    return `
export function ${componentName}() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  ${spec.components.map(c => this.generateComponentCode(c)).join('\\n\\n')}

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">${spec.name}</h1>
      ${spec.description ? `<p className="text-muted-foreground">${spec.description}</p>` : ''}
      
      ${spec.components.map((c, i) => `<div key="${i}">{renderComponent${i}()}</div>`).join('\\n      ')}
    </div>
  );
}`;
  }

  private generateComponentCode(component: UIComponent): string {
    const renderFnName = `renderComponent${Math.random().toString(36).substr(2, 9)}`;
    
    switch (component.type) {
      case 'form':
        return this.generateFormComponent(component, renderFnName);
      case 'table':
        return this.generateTableComponent(component, renderFnName);
      case 'dashboard':
        return this.generateDashboardComponent(component, renderFnName);
      default:
        return this.generateGenericComponent(component, renderFnName);
    }
  }

  private generateFormComponent(component: UIComponent, fnName: string): string {
    const fields = component.fields || [];
    
    return `
  const ${fnName} = () => {
    const { register, handleSubmit, formState: { errors } } = useForm();
    
    const onSubmit = async (data) => {
      setLoading(true);
      try {
        // Handle form submission
        ${component.actions?.find(a => a.type === 'submit')?.toolName ? 
          `await callTool('${component.actions.find(a => a.type === 'submit')?.toolName}', data);` :
          'console.log(data);'
        }
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    return (
      <Card>
        <CardHeader>
          <CardTitle>${component.title}</CardTitle>
          ${component.description ? `<p className="text-sm text-muted-foreground">${component.description}</p>` : ''}
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            ${fields.map(field => this.generateFormField(field)).join('\\n            ')}
            
            <div className="flex gap-2">
              ${component.actions?.map(action => this.generateAction(action)).join('\\n              ') || ''}
            </div>
          </form>
        </CardContent>
      </Card>
    );
  };`;
  }

  private generateFormField(field: UIField): string {
    switch (field.type) {
      case 'select':
        return `
<div className="space-y-2">
  <Label htmlFor="${field.name}">${field.label}</Label>
  <Select {...register("${field.name}"${field.required ? ', { required: true }' : ''})}>
    <SelectTrigger id="${field.name}">
      <SelectValue placeholder="${field.placeholder || `Select ${field.label}`}" />
    </SelectTrigger>
    <SelectContent>
      ${field.options?.map(opt => 
        `<SelectItem value="${opt.value}">${opt.label}</SelectItem>`
      ).join('\\n      ') || ''}
    </SelectContent>
  </Select>
  {errors.${field.name} && <span className="text-sm text-red-500">This field is required</span>}
</div>`;

      case 'textarea':
        return `
<div className="space-y-2">
  <Label htmlFor="${field.name}">${field.label}</Label>
  <Textarea
    id="${field.name}"
    placeholder="${field.placeholder || ''}"
    {...register("${field.name}"${field.required ? ', { required: true }' : ''})}
  />
  {errors.${field.name} && <span className="text-sm text-red-500">This field is required</span>}
</div>`;

      case 'boolean':
        return `
<div className="flex items-center space-x-2">
  <Checkbox id="${field.name}" {...register("${field.name}")} />
  <Label htmlFor="${field.name}">${field.label}</Label>
</div>`;

      default:
        return `
<div className="space-y-2">
  <Label htmlFor="${field.name}">${field.label}</Label>
  <Input
    id="${field.name}"
    type="${field.type}"
    placeholder="${field.placeholder || ''}"
    {...register("${field.name}"${field.required ? ', { required: true }' : ''})}
  />
  {errors.${field.name} && <span className="text-sm text-red-500">This field is required</span>}
</div>`;
    }
  }

  private generateAction(action: UIAction): string {
    const variant = action.variant || 'default';
    const type = action.type === 'submit' ? 'submit' : 'button';
    
    return `<Button type="${type}" variant="${variant}">${action.label}</Button>`;
  }

  private generateTableComponent(component: UIComponent, fnName: string): string {
    return `
  const ${fnName} = () => {
    return (
      <Card>
        <CardHeader>
          <CardTitle>${component.title}</CardTitle>
          ${component.description ? `<p className="text-sm text-muted-foreground">${component.description}</p>` : ''}
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                ${component.fields?.map(f => `<TableHead>${f.label}</TableHead>`).join('\\n                ') || ''}
              </TableRow>
            </TableHeader>
            <TableBody>
              {data?.map((row, i) => (
                <TableRow key={i}>
                  ${component.fields?.map(f => `<TableCell>{row.${f.name}}</TableCell>`).join('\\n                  ') || ''}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    );
  };`;
  }

  private generateDashboardComponent(component: UIComponent, fnName: string): string {
    return `
  const ${fnName} = () => {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        ${component.children?.map((child, i) => 
          `<div key="${i}">{renderChild${i}()}</div>`
        ).join('\\n        ') || ''}
      </div>
    );
  };`;
  }

  private generateGenericComponent(component: UIComponent, fnName: string): string {
    return `
  const ${fnName} = () => {
    return (
      <Card>
        <CardHeader>
          <CardTitle>${component.title}</CardTitle>
          ${component.description ? `<p className="text-sm text-muted-foreground">${component.description}</p>` : ''}
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            ${component.children ? 
              component.children.map((_, i) => `{renderChild${i}()}`).join('\\n            ') :
              '<p>Component content</p>'
            }
          </div>
        </CardContent>
      </Card>
    );
  };`;
  }

  private toPascalCase(str: string): string {
    return str
      .replace(/[^a-zA-Z0-9]/g, ' ')
      .split(' ')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
      .join('');
  }

  private async formatCode(code: string): Promise<string> {
    try {
      return await prettier.format(code, {
        parser: 'typescript',
        semi: true,
        singleQuote: true,
        tabWidth: 2,
      });
    } catch {
      return code;
    }
  }
}