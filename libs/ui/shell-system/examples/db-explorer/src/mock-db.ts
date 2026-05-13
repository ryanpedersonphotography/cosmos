/**
 * Mock database — keeps the POC self-contained (no real backend). Real
 * apps would replace this with an HTTP / RPC / driver client behind the
 * same shape (`listTables()`, `getRows(table)`, `runQuery(sql)`).
 */

export interface ColumnDef {
  name: string;
  type: 'integer' | 'text' | 'date' | 'boolean';
  nullable?: boolean;
  primary?: boolean;
  fk?: { table: string; column: string };
}

export interface TableDef {
  name: string;
  columns: ColumnDef[];
  rowCount: number;
}

export const TABLES: TableDef[] = [
  {
    name: 'users',
    rowCount: 12_403,
    columns: [
      { name: 'id', type: 'integer', primary: true },
      { name: 'email', type: 'text' },
      { name: 'created_at', type: 'date' },
      { name: 'is_active', type: 'boolean' },
    ],
  },
  {
    name: 'orders',
    rowCount: 8_771,
    columns: [
      { name: 'id', type: 'integer', primary: true },
      { name: 'user_id', type: 'integer', fk: { table: 'users', column: 'id' } },
      { name: 'placed_at', type: 'date' },
      { name: 'status', type: 'text' },
      { name: 'total_cents', type: 'integer' },
    ],
  },
  {
    name: 'products',
    rowCount: 412,
    columns: [
      { name: 'sku', type: 'text', primary: true },
      { name: 'title', type: 'text' },
      { name: 'price_cents', type: 'integer' },
      { name: 'available', type: 'boolean' },
    ],
  },
  {
    name: 'order_items',
    rowCount: 21_034,
    columns: [
      { name: 'id', type: 'integer', primary: true },
      { name: 'order_id', type: 'integer', fk: { table: 'orders', column: 'id' } },
      { name: 'sku', type: 'text', fk: { table: 'products', column: 'sku' } },
      { name: 'quantity', type: 'integer' },
    ],
  },
];

export type Row = Record<string, string | number | boolean | null>;

export function getRows(tableName: string, limit = 12): Row[] {
  const table = TABLES.find((t) => t.name === tableName);
  if (!table) return [];
  return Array.from({ length: Math.min(limit, table.rowCount) }, (_, i) =>
    Object.fromEntries(
      table.columns.map((c) => [c.name, mockValue(c, i)]),
    ) as Row,
  );
}

function mockValue(c: ColumnDef, i: number): string | number | boolean | null {
  if (c.nullable && i % 5 === 0) return null;
  if (c.primary && c.type === 'integer') return i + 1;
  if (c.fk) return ((i * 7) % 30) + 1;
  if (c.name.endsWith('_at')) {
    const d = new Date(Date.UTC(2025, 0, i + 1));
    return d.toISOString().slice(0, 10);
  }
  if (c.name === 'email') return `user${i + 1}@example.com`;
  if (c.name === 'status') return ['pending', 'paid', 'shipped'][i % 3]!;
  if (c.name === 'title') return ['Notebook', 'Pen', 'Mug', 'Lamp'][i % 4]!;
  if (c.name === 'sku') return `SKU-${1000 + i}`;
  if (c.type === 'integer') return (i + 1) * 17;
  if (c.type === 'boolean') return i % 2 === 0;
  return `value-${i}`;
}

export function runQuery(sql: string): { columns: string[]; rows: Row[] } {
  const text = sql.trim().toLowerCase();
  // Pretend we parsed it — just match the first FROM <table> we see.
  const match = text.match(/from\s+(\w+)/);
  if (!match) return { columns: [], rows: [] };
  const tableName = match[1]!;
  const table = TABLES.find((t) => t.name === tableName);
  if (!table) return { columns: [], rows: [] };
  const cols = table.columns.map((c) => c.name);
  return { columns: cols, rows: getRows(tableName, 8) };
}
