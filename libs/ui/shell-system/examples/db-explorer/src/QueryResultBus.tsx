import { createContext, useContext, useMemo, useRef, type ReactNode } from 'react';
import type { Row } from './mock-db';

export interface QueryResult {
  columns: string[];
  rows: Row[];
  sql: string;
}

interface QueryResultBus {
  send: (result: QueryResult) => void;
  setHandler: (handler: ((result: QueryResult) => void) | null) => void;
}

const fallbackBus: QueryResultBus = {
  send: (result) => {
    void result;
  },
  setHandler: (handler) => {
    void handler;
  },
};
const QueryResultBusContext = createContext<QueryResultBus | null>(null);

export function QueryResultBusProvider({ children }: { children: ReactNode }) {
  const onResult = useRef<((result: QueryResult) => void) | null>(null);
  const value = useMemo<QueryResultBus>(
    () => ({
      send: (result) => {
        onResult.current?.(result);
      },
      setHandler: (handler) => {
        onResult.current = handler;
      },
    }),
    [],
  );
  return <QueryResultBusContext.Provider value={value}>{children}</QueryResultBusContext.Provider>;
}

export function useQueryResultBus(): QueryResultBus {
  return useContext(QueryResultBusContext) ?? fallbackBus;
}
