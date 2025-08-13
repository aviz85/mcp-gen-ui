import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { FormBuilder } from './form-builder.js';

describe('FormBuilder', () => {
  const mockOnSubmit = vi.fn();
  const mockOnCancel = vi.fn();

  const schema = {
    type: 'object',
    properties: {
      name: {
        type: 'string',
        title: 'Name',
        description: 'Enter your name',
      },
      email: {
        type: 'string',
        title: 'Email',
        format: 'email',
      },
      age: {
        type: 'number',
        title: 'Age',
        minimum: 0,
        maximum: 120,
      },
      country: {
        type: 'string',
        title: 'Country',
        enum: ['USA', 'Canada', 'UK'],
      },
      newsletter: {
        type: 'boolean',
        title: 'Subscribe to newsletter',
      },
      bio: {
        type: 'string',
        title: 'Bio',
        maxLength: 500,
      },
    },
    required: ['name', 'email'],
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should render all form fields', () => {
    render(
      <FormBuilder
        schema={schema}
        onSubmit={mockOnSubmit}
      />
    );

    expect(screen.getByLabelText(/Name/)).toBeInTheDocument();
    expect(screen.getByLabelText(/Email/)).toBeInTheDocument();
    expect(screen.getByLabelText(/Age/)).toBeInTheDocument();
    expect(screen.getByLabelText(/Country/)).toBeInTheDocument();
    expect(screen.getByLabelText(/Subscribe to newsletter/)).toBeInTheDocument();
    expect(screen.getByLabelText(/Bio/)).toBeInTheDocument();
  });

  it('should show required indicators', () => {
    render(
      <FormBuilder
        schema={schema}
        onSubmit={mockOnSubmit}
      />
    );

    const nameLabel = screen.getByText('Name');
    const emailLabel = screen.getByText('Email');
    
    expect(nameLabel.nextSibling?.textContent).toContain('*');
    expect(emailLabel.nextSibling?.textContent).toContain('*');
  });

  it('should render field descriptions', () => {
    render(
      <FormBuilder
        schema={schema}
        onSubmit={mockOnSubmit}
      />
    );

    expect(screen.getByText('Enter your name')).toBeInTheDocument();
  });

  it('should render select field with options', () => {
    render(
      <FormBuilder
        schema={schema}
        onSubmit={mockOnSubmit}
      />
    );

    const countrySelect = screen.getByRole('combobox', { name: /Country/ });
    fireEvent.click(countrySelect);
    
    expect(screen.getByText('USA')).toBeInTheDocument();
    expect(screen.getByText('Canada')).toBeInTheDocument();
    expect(screen.getByText('UK')).toBeInTheDocument();
  });

  it('should render checkbox field', () => {
    render(
      <FormBuilder
        schema={schema}
        onSubmit={mockOnSubmit}
      />
    );

    const checkbox = screen.getByRole('checkbox', { name: /Subscribe to newsletter/ });
    expect(checkbox).toBeInTheDocument();
    expect(checkbox).not.toBeChecked();
  });

  it('should validate required fields', async () => {
    render(
      <FormBuilder
        schema={schema}
        onSubmit={mockOnSubmit}
      />
    );

    const submitButton = screen.getByRole('button', { name: /Submit/ });
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(screen.getAllByText('This field is required')).toHaveLength(2);
    });
    
    expect(mockOnSubmit).not.toHaveBeenCalled();
  });

  it('should validate email format', async () => {
    render(
      <FormBuilder
        schema={schema}
        onSubmit={mockOnSubmit}
      />
    );

    const nameInput = screen.getByLabelText(/Name/);
    const emailInput = screen.getByLabelText(/Email/);
    
    fireEvent.change(nameInput, { target: { value: 'John Doe' } });
    fireEvent.change(emailInput, { target: { value: 'invalid-email' } });
    
    const submitButton = screen.getByRole('button', { name: /Submit/ });
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText('Invalid email address')).toBeInTheDocument();
    });
    
    expect(mockOnSubmit).not.toHaveBeenCalled();
  });

  it('should submit form with valid data', async () => {
    render(
      <FormBuilder
        schema={schema}
        onSubmit={mockOnSubmit}
      />
    );

    const nameInput = screen.getByLabelText(/Name/);
    const emailInput = screen.getByLabelText(/Email/);
    
    fireEvent.change(nameInput, { target: { value: 'John Doe' } });
    fireEvent.change(emailInput, { target: { value: 'john@example.com' } });
    
    const submitButton = screen.getByRole('button', { name: /Submit/ });
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(mockOnSubmit).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'John Doe',
          email: 'john@example.com',
        })
      );
    });
  });

  it('should call onCancel when cancel button is clicked', () => {
    render(
      <FormBuilder
        schema={schema}
        onSubmit={mockOnSubmit}
        onCancel={mockOnCancel}
      />
    );

    const cancelButton = screen.getByRole('button', { name: /Cancel/ });
    fireEvent.click(cancelButton);
    
    expect(mockOnCancel).toHaveBeenCalled();
  });

  it('should use custom button labels', () => {
    render(
      <FormBuilder
        schema={schema}
        onSubmit={mockOnSubmit}
        onCancel={mockOnCancel}
        submitLabel="Save"
        cancelLabel="Discard"
      />
    );

    expect(screen.getByRole('button', { name: /Save/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Discard/ })).toBeInTheDocument();
  });

  it('should populate default values', () => {
    const defaultValues = {
      name: 'Jane Doe',
      email: 'jane@example.com',
      age: 25,
    };

    render(
      <FormBuilder
        schema={schema}
        onSubmit={mockOnSubmit}
        defaultValues={defaultValues}
      />
    );

    expect(screen.getByLabelText(/Name/)).toHaveValue('Jane Doe');
    expect(screen.getByLabelText(/Email/)).toHaveValue('jane@example.com');
    expect(screen.getByLabelText(/Age/)).toHaveValue(25);
  });
});