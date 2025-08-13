import { z } from 'zod';

export class CalculatorService {
  getTools() {
    return [
      {
        name: 'calculator.add',
        description: 'Add two numbers',
        inputSchema: {
          type: 'object',
          properties: {
            a: {
              type: 'number',
              description: 'First number',
            },
            b: {
              type: 'number',
              description: 'Second number',
            },
          },
          required: ['a', 'b'],
        },
      },
      {
        name: 'calculator.subtract',
        description: 'Subtract two numbers',
        inputSchema: {
          type: 'object',
          properties: {
            a: {
              type: 'number',
              description: 'First number',
            },
            b: {
              type: 'number',
              description: 'Second number',
            },
          },
          required: ['a', 'b'],
        },
      },
      {
        name: 'calculator.multiply',
        description: 'Multiply two numbers',
        inputSchema: {
          type: 'object',
          properties: {
            a: {
              type: 'number',
              description: 'First number',
            },
            b: {
              type: 'number',
              description: 'Second number',
            },
          },
          required: ['a', 'b'],
        },
      },
      {
        name: 'calculator.divide',
        description: 'Divide two numbers',
        inputSchema: {
          type: 'object',
          properties: {
            a: {
              type: 'number',
              description: 'Dividend',
            },
            b: {
              type: 'number',
              description: 'Divisor',
            },
          },
          required: ['a', 'b'],
        },
      },
      {
        name: 'calculator.evaluate',
        description: 'Evaluate a mathematical expression',
        inputSchema: {
          type: 'object',
          properties: {
            expression: {
              type: 'string',
              description: 'Mathematical expression to evaluate (e.g., "2 + 3 * 4")',
            },
          },
          required: ['expression'],
        },
      },
    ];
  }

  getResources() {
    return [];
  }

  async callTool(name: string, args: any) {
    switch (name) {
      case 'calculator.add':
        return this.add(args);
      case 'calculator.subtract':
        return this.subtract(args);
      case 'calculator.multiply':
        return this.multiply(args);
      case 'calculator.divide':
        return this.divide(args);
      case 'calculator.evaluate':
        return this.evaluate(args);
      default:
        throw new Error(`Unknown tool: ${name}`);
    }
  }

  private add(args: any) {
    const result = args.a + args.b;
    return {
      content: [
        {
          type: 'text',
          text: `${args.a} + ${args.b} = ${result}`,
        },
        {
          type: 'json',
          data: { result },
        },
      ],
    };
  }

  private subtract(args: any) {
    const result = args.a - args.b;
    return {
      content: [
        {
          type: 'text',
          text: `${args.a} - ${args.b} = ${result}`,
        },
        {
          type: 'json',
          data: { result },
        },
      ],
    };
  }

  private multiply(args: any) {
    const result = args.a * args.b;
    return {
      content: [
        {
          type: 'text',
          text: `${args.a} × ${args.b} = ${result}`,
        },
        {
          type: 'json',
          data: { result },
        },
      ],
    };
  }

  private divide(args: any) {
    if (args.b === 0) {
      return {
        content: [
          {
            type: 'text',
            text: 'Error: Division by zero',
          },
        ],
        isError: true,
      };
    }
    
    const result = args.a / args.b;
    return {
      content: [
        {
          type: 'text',
          text: `${args.a} ÷ ${args.b} = ${result}`,
        },
        {
          type: 'json',
          data: { result },
        },
      ],
    };
  }

  private evaluate(args: any) {
    try {
      // Simple and safe expression evaluator
      // Only allows numbers, operators, and parentheses
      const expression = args.expression.replace(/[^0-9+\-*/().\s]/g, '');
      
      if (expression !== args.expression) {
        throw new Error('Invalid characters in expression');
      }
      
      // Use Function constructor for safe evaluation
      const result = new Function('return ' + expression)();
      
      return {
        content: [
          {
            type: 'text',
            text: `${args.expression} = ${result}`,
          },
          {
            type: 'json',
            data: { result },
          },
        ],
      };
    } catch (error: any) {
      return {
        content: [
          {
            type: 'text',
            text: `Error evaluating expression: ${error.message}`,
          },
        ],
        isError: true,
      };
    }
  }
}