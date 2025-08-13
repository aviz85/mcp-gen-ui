import React, { useState, useEffect } from 'react';
import { 
  Button, 
  Card, 
  CardContent, 
  CardHeader, 
  CardTitle, 
  Input, 
  Label, 
  Textarea,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@mcp-gen-ui/ui-kit';

interface CustomInterfaceProps {
  onToolCall?: (toolName: string, args: any) => Promise<any>;
}

export function CustomInterface({ onToolCall }: CustomInterfaceProps) {
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const formData = new FormData(event.target as HTMLFormElement);
    const args: any = {};
    
    for (const [key, value] of formData.entries()) {
      args[key] = value;
    }

    try {
      setLoading(true);
      if (onToolCall) {
        const result = await onToolCall('unknown', args);
        console.log('Tool result:', result);
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    try {
      setLoading(true);
      if (onToolCall) {
        const result = await onToolCall('unknown', {});
        if (result.content && result.content[1]?.data) {
          setData(result.content[1].data);
        }
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 p-6">
      <h1 className="text-3xl font-bold text-gray-900">CustomInterface</h1>
      <p className="text-gray-600">Generated interface based on your requirements</p>
      
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-700">
          Error: {error}
        </div>
      )}

      
    </div>
  );
}

export default CustomInterface;