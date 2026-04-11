import { useCallback, useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import apiClient from '../api/client';
import type { LogEntry, LogsResponse } from '../types';

interface UseLogPollingOptions {
  enabled?: boolean;
  logger?: string;
  level?: string;
  maxEntries?: number;
}

export function useLogPolling({
  enabled = true,
  logger,
  level,
  maxEntries = 500,
}: UseLogPollingOptions = {}) {
  const cursorRef = useRef(0);
  const [logs, setLogs] = useState<LogEntry[]>([]);

  const query = useQuery({
    queryKey: ['logs', logger, level],
    queryFn: async (): Promise<LogsResponse> => {
      const params: Record<string, string> = {
        cursor: String(cursorRef.current),
      };
      if (logger) params.logger = logger;
      if (level) params.level = level;
      const response = await apiClient.get<LogsResponse>('/logs', { params });
      return response.data;
    },
    enabled,
    refetchInterval: (query) => {
      if (query.state.data?.has_more) return 100; // catch up quickly
      return 1000;
    },
    refetchIntervalInBackground: true,
    notifyOnChangeProps: ['data'],
  });

  useEffect(() => {
    if (query.data && query.data.entries.length > 0) {
      cursorRef.current = query.data.cursor;
      setLogs((prev) => {
        const combined = [...prev, ...query.data.entries];
        return combined.length > maxEntries
          ? combined.slice(combined.length - maxEntries)
          : combined;
      });
    }
  }, [query.data, maxEntries]);

  const clear = useCallback(() => {
    setLogs([]);
  }, []);

  return {
    logs,
    isPolling: enabled,
    clear,
  };
}
