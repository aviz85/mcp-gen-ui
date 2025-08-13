import React, { useEffect, useRef, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './card.js';
import { Button } from './button.js';
import { cn } from '../lib/utils.js';
import { Pause, Play, Download, Copy, Check } from 'lucide-react';

interface StreamViewerProps {
  title?: string;
  className?: string;
  onCancel?: () => void;
  autoScroll?: boolean;
  maxLines?: number;
}

export function StreamViewer({
  title = 'Stream Output',
  className,
  onCancel,
  autoScroll = true,
  maxLines = 1000,
}: StreamViewerProps) {
  const [lines, setLines] = useState<string[]>([]);
  const [isPaused, setIsPaused] = useState(false);
  const [copied, setCopied] = useState(false);
  const contentRef = useRef<HTMLDivElement>(null);
  const shouldScrollRef = useRef(autoScroll);

  useEffect(() => {
    if (!isPaused && shouldScrollRef.current && contentRef.current) {
      contentRef.current.scrollTop = contentRef.current.scrollHeight;
    }
  }, [lines, isPaused]);

  const addLine = (line: string) => {
    setLines((prev) => {
      const newLines = [...prev, line];
      if (newLines.length > maxLines) {
        return newLines.slice(-maxLines);
      }
      return newLines;
    });
  };

  const clear = () => {
    setLines([]);
  };

  const handleCopy = async () => {
    await navigator.clipboard.writeText(lines.join('\\n'));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const blob = new Blob([lines.join('\\n')], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `stream-output-${Date.now()}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleScroll = () => {
    if (!contentRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } = contentRef.current;
    shouldScrollRef.current = scrollHeight - scrollTop - clientHeight < 100;
  };

  // Public API
  React.useImperativeHandle(
    React.useRef(null),
    () => ({
      addLine,
      clear,
      getLines: () => lines,
    }),
    [lines]
  );

  return (
    <Card className={cn('flex flex-col h-full', className)}>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="icon"
            onClick={() => setIsPaused(!isPaused)}
            title={isPaused ? 'Resume' : 'Pause'}
          >
            {isPaused ? (
              <Play className="h-4 w-4" />
            ) : (
              <Pause className="h-4 w-4" />
            )}
          </Button>
          <Button
            variant="outline"
            size="icon"
            onClick={handleCopy}
            title="Copy to clipboard"
          >
            {copied ? (
              <Check className="h-4 w-4" />
            ) : (
              <Copy className="h-4 w-4" />
            )}
          </Button>
          <Button
            variant="outline"
            size="icon"
            onClick={handleDownload}
            title="Download"
          >
            <Download className="h-4 w-4" />
          </Button>
          {onCancel && (
            <Button variant="destructive" size="sm" onClick={onCancel}>
              Cancel
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent className="flex-1 p-0">
        <div
          ref={contentRef}
          onScroll={handleScroll}
          className="h-full overflow-auto bg-muted/50 p-4 font-mono text-xs"
        >
          {lines.length === 0 ? (
            <div className="text-muted-foreground">Waiting for stream data...</div>
          ) : (
            lines.map((line, index) => (
              <div key={index} className="whitespace-pre-wrap break-all">
                {line}
              </div>
            ))
          )}
        </div>
      </CardContent>
    </Card>
  );
}