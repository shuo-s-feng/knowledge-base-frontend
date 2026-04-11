import { useState } from 'react';
import { useLogPolling } from '../hooks/useLogPolling';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import type { LogEntry } from '../types';

const LEVEL_COLORS: Record<string, string> = {
  DEBUG: 'text-zinc-500',
  INFO: 'text-zinc-300',
  WARNING: 'text-amber-400',
  ERROR: 'text-red-400',
  CRITICAL: 'text-red-500 font-bold',
};

const LEVEL_OPTIONS = ['ALL', 'DEBUG', 'INFO', 'WARNING', 'ERROR'] as const;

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

export default function LogsPage() {
  const [level, setLevel] = useState<string>('ALL');
  const [autoScroll, setAutoScroll] = useState(true);

  const { logs, isPolling, clear } = useLogPolling({
    enabled: true,
    level: level === 'ALL' ? undefined : level,
    maxEntries: 1000,
  });

  const scrollRef = (el: HTMLDivElement | null) => {
    if (el && autoScroll) {
      el.scrollTop = el.scrollHeight;
    }
  };

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-bold">Logs</h1>
          {isPolling && (
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-green-500" />
            </span>
          )}
          <Badge variant="secondary">{logs.length} entries</Badge>
        </div>
        <div className="flex items-center gap-2">
          {/* Level filter */}
          <div className="flex bg-secondary rounded-md border border-border text-sm">
            {LEVEL_OPTIONS.map((l) => (
              <button
                key={l}
                onClick={() => setLevel(l)}
                className={`px-2.5 py-1 transition-colors ${
                  level === l
                    ? 'bg-background shadow-sm text-foreground'
                    : 'text-muted-foreground hover:text-foreground'
                } ${l === 'ALL' ? 'rounded-l-md' : ''} ${l === 'ERROR' ? 'rounded-r-md' : ''}`}
              >
                {l}
              </button>
            ))}
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setAutoScroll(!autoScroll)}
            className={autoScroll ? 'border-green-500/50' : ''}
          >
            {autoScroll ? 'Auto-scroll ON' : 'Auto-scroll OFF'}
          </Button>
          <Button variant="outline" size="sm" onClick={clear}>
            Clear
          </Button>
        </div>
      </div>

      {/* Log output */}
      <div
        ref={scrollRef}
        className="flex-1 rounded-md border border-zinc-700 bg-zinc-900 p-3 font-mono text-xs overflow-y-auto min-h-0"
      >
        {logs.length === 0 ? (
          <div className="text-zinc-600 italic">Waiting for log entries...</div>
        ) : (
          logs.map((entry) => <LogLine key={entry.id} entry={entry} />)
        )}
      </div>
    </div>
  );
}
