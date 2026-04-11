import { useEffect, useRef, useState } from 'react';
import { useLogPolling } from '../hooks/useLogPolling';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import type { LogEntry } from '../types';

interface LogViewerProps {
  enabled?: boolean;
  logger?: string;
  level?: string;
}

const LEVEL_COLORS: Record<string, string> = {
  DEBUG: 'text-zinc-500',
  INFO: 'text-zinc-300',
  WARNING: 'text-amber-400',
  ERROR: 'text-red-400',
  CRITICAL: 'text-red-500 font-bold',
};

function formatTimestamp(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleTimeString('en-US', { hour12: false, fractionalSecondDigits: 3 });
}

function LogLine({ entry }: { entry: LogEntry }) {
  const color = LEVEL_COLORS[entry.level] || 'text-zinc-300';
  return (
    <div className={`${color} whitespace-pre-wrap break-all leading-5`}>
      <span className="text-zinc-600">{formatTimestamp(entry.timestamp)}</span>{' '}
      {entry.message}
    </div>
  );
}

export default function LogViewer({ enabled = true, logger, level }: LogViewerProps) {
  const [expanded, setExpanded] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const { logs, isPolling, clear } = useLogPolling({ enabled: enabled && expanded, logger, level });

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [logs]);

  return (
    <div className="mt-2">
      <button
        onClick={() => setExpanded(!expanded)}
        className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
      >
        <span>{expanded ? '\u25BC' : '\u25B6'} Logs</span>
        {logs.length > 0 && (
          <Badge variant="secondary" className="text-xs">
            {logs.length}
          </Badge>
        )}
        {isPolling && (
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500" />
          </span>
        )}
      </button>

      {expanded && (
        <div className="mt-2 rounded-md border border-zinc-700 bg-zinc-900 overflow-hidden">
          <div className="flex items-center justify-end px-2 py-1 border-b border-zinc-700">
            <Button variant="ghost" size="sm" className="h-6 text-xs text-zinc-400" onClick={clear}>
              Clear
            </Button>
          </div>
          <div
            ref={scrollRef}
            className="p-2 font-mono text-xs max-h-80 overflow-y-auto"
          >
            {logs.length === 0 ? (
              <div className="text-zinc-600 italic">No log entries yet...</div>
            ) : (
              logs.map((entry) => <LogLine key={entry.id} entry={entry} />)
            )}
          </div>
        </div>
      )}
    </div>
  );
}
