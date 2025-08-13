import React from 'react';
import { useForm } from 'react-hook-form';
import { Button } from './button.js';
import { Input } from './input.js';
import { Textarea } from './textarea.js';
import { Label } from './label.js';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './select.js';
import { Checkbox } from './checkbox.js';
import { cn } from '../lib/utils.js';

interface JsonSchema {
  type?: string;
  properties?: Record<string, any>;
  required?: string[];
  enum?: any[];
  items?: any;
  oneOf?: any[];
  anyOf?: any[];
  allOf?: any[];
  title?: string;
  description?: string;
  default?: any;
  examples?: any[];
  minimum?: number;
  maximum?: number;
  minLength?: number;
  maxLength?: number;
  pattern?: string;
  format?: string;
}

interface FormBuilderProps {
  schema: JsonSchema;
  onSubmit: (data: any) => void | Promise<void>;
  onCancel?: () => void;
  submitLabel?: string;
  cancelLabel?: string;
  className?: string;
  defaultValues?: any;
}

export function FormBuilder({
  schema,
  onSubmit,
  onCancel,
  submitLabel = 'Submit',
  cancelLabel = 'Cancel',
  className,
  defaultValues,
}: FormBuilderProps) {
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({
    defaultValues,
  });

  const renderField = (name: string, fieldSchema: JsonSchema, required = false) => {
    const label = fieldSchema.title || name;
    const description = fieldSchema.description;
    const error = errors[name];

    if (fieldSchema.enum) {
      return (
        <div key={name} className="space-y-2">
          <Label htmlFor={name}>
            {label}
            {required && <span className="text-red-500 ml-1">*</span>}
          </Label>
          {description && (
            <p className="text-sm text-muted-foreground">{description}</p>
          )}
          <Select {...register(name, { required })}>
            <SelectTrigger id={name}>
              <SelectValue placeholder={`Select ${label.toLowerCase()}`} />
            </SelectTrigger>
            <SelectContent>
              {fieldSchema.enum.map((value: any) => (
                <SelectItem key={value} value={String(value)}>
                  {String(value)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {error && (
            <p className="text-sm text-red-500">This field is required</p>
          )}
        </div>
      );
    }

    switch (fieldSchema.type) {
      case 'boolean':
        return (
          <div key={name} className="flex items-center space-x-2">
            <Checkbox
              id={name}
              {...register(name)}
            />
            <Label htmlFor={name}>
              {label}
              {required && <span className="text-red-500 ml-1">*</span>}
            </Label>
          </div>
        );

      case 'integer':
      case 'number':
        return (
          <div key={name} className="space-y-2">
            <Label htmlFor={name}>
              {label}
              {required && <span className="text-red-500 ml-1">*</span>}
            </Label>
            {description && (
              <p className="text-sm text-muted-foreground">{description}</p>
            )}
            <Input
              id={name}
              type="number"
              step={fieldSchema.type === 'integer' ? 1 : 'any'}
              min={fieldSchema.minimum}
              max={fieldSchema.maximum}
              {...register(name, {
                required,
                min: fieldSchema.minimum,
                max: fieldSchema.maximum,
              })}
            />
            {error && (
              <p className="text-sm text-red-500">
                {error.type === 'required' ? 'This field is required' : error.message}
              </p>
            )}
          </div>
        );

      case 'string':
      default:
        if (fieldSchema.format === 'date') {
          return (
            <div key={name} className="space-y-2">
              <Label htmlFor={name}>
                {label}
                {required && <span className="text-red-500 ml-1">*</span>}
              </Label>
              {description && (
                <p className="text-sm text-muted-foreground">{description}</p>
              )}
              <Input
                id={name}
                type="date"
                {...register(name, { required })}
              />
              {error && (
                <p className="text-sm text-red-500">This field is required</p>
              )}
            </div>
          );
        }

        if (fieldSchema.format === 'email') {
          return (
            <div key={name} className="space-y-2">
              <Label htmlFor={name}>
                {label}
                {required && <span className="text-red-500 ml-1">*</span>}
              </Label>
              {description && (
                <p className="text-sm text-muted-foreground">{description}</p>
              )}
              <Input
                id={name}
                type="email"
                {...register(name, {
                  required,
                  pattern: {
                    value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                    message: 'Invalid email address',
                  },
                })}
              />
              {error && (
                <p className="text-sm text-red-500">
                  {error.type === 'required' ? 'This field is required' : error.message}
                </p>
              )}
            </div>
          );
        }

        if (fieldSchema.maxLength && fieldSchema.maxLength > 100) {
          return (
            <div key={name} className="space-y-2">
              <Label htmlFor={name}>
                {label}
                {required && <span className="text-red-500 ml-1">*</span>}
              </Label>
              {description && (
                <p className="text-sm text-muted-foreground">{description}</p>
              )}
              <Textarea
                id={name}
                {...register(name, {
                  required,
                  minLength: fieldSchema.minLength,
                  maxLength: fieldSchema.maxLength,
                  pattern: fieldSchema.pattern ? new RegExp(fieldSchema.pattern) : undefined,
                })}
              />
              {error && (
                <p className="text-sm text-red-500">
                  {error.type === 'required' ? 'This field is required' : error.message}
                </p>
              )}
            </div>
          );
        }

        return (
          <div key={name} className="space-y-2">
            <Label htmlFor={name}>
              {label}
              {required && <span className="text-red-500 ml-1">*</span>}
            </Label>
            {description && (
              <p className="text-sm text-muted-foreground">{description}</p>
            )}
            <Input
              id={name}
              type="text"
              {...register(name, {
                required,
                minLength: fieldSchema.minLength,
                maxLength: fieldSchema.maxLength,
                pattern: fieldSchema.pattern ? new RegExp(fieldSchema.pattern) : undefined,
              })}
            />
            {error && (
              <p className="text-sm text-red-500">
                {error.type === 'required' ? 'This field is required' : error.message}
              </p>
            )}
          </div>
        );
    }
  };

  const fields = schema.properties
    ? Object.entries(schema.properties).map(([name, fieldSchema]) =>
        renderField(name, fieldSchema, schema.required?.includes(name))
      )
    : [];

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className={cn('space-y-4', className)}
    >
      {fields}
      <div className="flex gap-2 pt-4">
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Submitting...' : submitLabel}
        </Button>
        {onCancel && (
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
            disabled={isSubmitting}
          >
            {cancelLabel}
          </Button>
        )}
      </div>
    </form>
  );
}