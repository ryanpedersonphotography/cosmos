# PostgreSQL Reference (Cosmos Data Model)

> Engine: PostgreSQL 15+ (via Supabase)
> Cosmos context: Data model north star uses nodes/relations/representations tables.
> Migrations: `supabase migration new`, `supabase db reset`

---

## Cosmos Data Model North Star

### Three-Table Model

```sql
-- 1. NODES — entities in the universe (characters, locations, items, events, etc.)
CREATE TABLE nodes (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  universe_id  UUID NOT NULL REFERENCES universes(id),
  owner_id     UUID NOT NULL,              -- Seam for future auth
  node_kind    node_kind NOT NULL,          -- ENUM: character, location, item, event, concept, ...
  name         TEXT NOT NULL,
  attributes   JSONB NOT NULL DEFAULT '{}', -- Extensible structured data
  temporal_anchor TSTZRANGE,               -- Optional time span for temporal nodes
  provenance   JSONB NOT NULL DEFAULT '{}', -- Origin tracking (source, tool, confidence)
  is_canonical BOOLEAN NOT NULL DEFAULT true,
  archived_at  TIMESTAMPTZ,                -- Soft delete
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. RELATIONS — edges between nodes
CREATE TABLE relations (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  universe_id     UUID NOT NULL REFERENCES universes(id),
  owner_id        UUID NOT NULL,
  source_node_id  UUID NOT NULL REFERENCES nodes(id),
  target_node_id  UUID NOT NULL REFERENCES nodes(id),
  relation_kind   relation_kind NOT NULL,   -- ENUM: parent_of, member_of, located_in, ...
  properties      JSONB NOT NULL DEFAULT '{}',
  provenance      JSONB NOT NULL DEFAULT '{}',
  is_canonical    BOOLEAN NOT NULL DEFAULT true,
  archived_at     TIMESTAMPTZ,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. REPRESENTATIONS — outputs (prose, images, maps, timelines)
CREATE TABLE representations (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  universe_id           UUID NOT NULL REFERENCES universes(id),
  owner_id              UUID NOT NULL,
  node_id               UUID REFERENCES nodes(id),        -- Optional: may be universe-level
  representation_medium representation_medium NOT NULL,    -- ENUM: prose, image, map, timeline, ...
  body                  JSONB NOT NULL DEFAULT '{}',       -- Medium-specific content
  authored_by           TEXT,                               -- Human / AI / tool attribution
  provenance            JSONB NOT NULL DEFAULT '{}',
  is_canonical          BOOLEAN NOT NULL DEFAULT true,
  archived_at           TIMESTAMPTZ,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

### ENUMs

```sql
CREATE TYPE node_kind AS ENUM (
  'character', 'location', 'item', 'event', 'concept',
  'faction', 'creature', 'vehicle', 'structure'
);

CREATE TYPE relation_kind AS ENUM (
  'parent_of', 'child_of', 'member_of', 'located_in',
  'owns', 'created_by', 'allied_with', 'opposed_to',
  'participated_in', 'contains', 'precedes', 'follows'
);

CREATE TYPE representation_medium AS ENUM (
  'prose', 'image', 'map', 'timeline', 'dialogue',
  'outline', 'summary', 'stat_block'
);
```

### Invariants

- **Universe-scoped**: Every entity belongs to a universe
- **Inhabitants, not narrative-owned**: Characters exist independently of stories
- **Multi-output per narrative**: Multiple representations per node
- **JSONB extensibility**: `attributes`, `properties`, `body` for schema-free data
- **UUID identity**: All PKs are UUID
- **owner_id seam**: Present on all tables for future auth/RLS
- **Soft delete**: `archived_at` instead of DELETE
- **Provenance everywhere**: Origin tracking on all content tables

---

## Schema Design Patterns

### Normalized + JSONB Hybrid

```sql
-- Structured columns for queryable/indexable fields
-- JSONB for extensible, schema-free attributes
CREATE TABLE nodes (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name       TEXT NOT NULL,                    -- Indexed, queryable
  node_kind  node_kind NOT NULL,               -- Indexed, filterable
  attributes JSONB NOT NULL DEFAULT '{}',      -- Extensible: {"height": "6ft", "class": "wizard"}
  -- ...
);

-- Query JSONB
SELECT * FROM nodes WHERE attributes->>'class' = 'wizard';
SELECT * FROM nodes WHERE attributes @> '{"alignment": "chaotic"}';
```

### UUID Primary Keys

```sql
-- gen_random_uuid() — built-in, no extension needed (PG 13+)
id UUID PRIMARY KEY DEFAULT gen_random_uuid()

-- UUIDv7 for time-sortable IDs (requires extension or application-level)
-- Prefer gen_random_uuid() unless time-ordering is critical
```

### Soft Deletes

```sql
-- Column
archived_at TIMESTAMPTZ,  -- NULL = active, non-NULL = soft-deleted

-- Default exclusion in queries
CREATE VIEW active_nodes AS
  SELECT * FROM nodes WHERE archived_at IS NULL;

-- Soft delete
UPDATE nodes SET archived_at = now() WHERE id = $1;

-- Restore
UPDATE nodes SET archived_at = NULL WHERE id = $1;
```

### Timestamps

```sql
created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
updated_at TIMESTAMPTZ NOT NULL DEFAULT now()

-- Auto-update trigger
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER set_updated_at
  BEFORE UPDATE ON nodes
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
```

---

## Migration Workflow (Supabase)

```bash
# Create a new migration
supabase migration new add_nodes_table
# → Creates supabase/migrations/<timestamp>_add_nodes_table.sql

# Edit the migration file, then apply
supabase db reset          # Drops and recreates from migrations (dev only)

# Generate migration from schema diff
supabase db diff --schema public -f add_new_column

# Dump current schema
supabase db dump --schema public > db/snapshots/schema.sql

# Push to remote
supabase db push

# Check migration status
supabase migration list
```

### Migration Best Practices

```sql
-- Always use IF NOT EXISTS / IF EXISTS for idempotency
CREATE TABLE IF NOT EXISTS nodes (...);
ALTER TABLE nodes ADD COLUMN IF NOT EXISTS bio TEXT;

-- ENUM additions (cannot be done in a transaction on some versions)
ALTER TYPE node_kind ADD VALUE IF NOT EXISTS 'artifact';

-- Data migrations: separate from schema migrations
-- Schema first, then data backfill in a separate migration
```

---

## Row Level Security (RLS)

```sql
-- Enable RLS on table
ALTER TABLE nodes ENABLE ROW LEVEL SECURITY;

-- Force RLS even for table owner
ALTER TABLE nodes FORCE ROW LEVEL SECURITY;

-- Read policy: users see only their own data
CREATE POLICY "Users read own nodes"
  ON nodes FOR SELECT
  USING (owner_id = auth.uid());

-- Insert policy: users can only insert with their own owner_id
CREATE POLICY "Users insert own nodes"
  ON nodes FOR INSERT
  WITH CHECK (owner_id = auth.uid());

-- Update policy: users can update only their own, non-archived
CREATE POLICY "Users update own nodes"
  ON nodes FOR UPDATE
  USING (owner_id = auth.uid() AND archived_at IS NULL)
  WITH CHECK (owner_id = auth.uid());

-- Delete policy (soft delete only — no real deletes)
CREATE POLICY "Users soft-delete own nodes"
  ON nodes FOR UPDATE
  USING (owner_id = auth.uid())
  WITH CHECK (owner_id = auth.uid());

-- Universe-scoped policy
CREATE POLICY "Universe members read nodes"
  ON nodes FOR SELECT
  USING (
    universe_id IN (
      SELECT universe_id FROM universe_members
      WHERE user_id = auth.uid()
    )
  );

-- Service role bypass (for server-side operations)
CREATE POLICY "Service role full access"
  ON nodes FOR ALL
  USING (auth.role() = 'service_role');
```

### RLS with Supabase Auth

```sql
-- auth.uid() returns the authenticated user's UUID
-- auth.role() returns 'authenticated', 'anon', or 'service_role'
-- auth.jwt() returns the full JWT claims

-- Setting app-level context for direct DB connections
SET LOCAL app.current_user_id = '<uuid>';
CREATE POLICY "tenant_isolation"
  ON nodes FOR ALL
  USING (owner_id = current_setting('app.current_user_id')::uuid);
```

---

## Index Strategies

### B-tree (Default)

```sql
-- Single column
CREATE INDEX idx_nodes_universe ON nodes(universe_id);
CREATE INDEX idx_nodes_kind ON nodes(node_kind);

-- Composite
CREATE INDEX idx_nodes_universe_kind ON nodes(universe_id, node_kind);

-- For soft-delete queries (most common: active records only)
CREATE INDEX idx_nodes_active ON nodes(universe_id)
  WHERE archived_at IS NULL;
```

### GIN (for JSONB)

```sql
-- General JSONB containment queries (@>, ?, ?|, ?&)
CREATE INDEX idx_nodes_attributes ON nodes USING GIN (attributes);

-- Specific path (more efficient for known queries)
CREATE INDEX idx_nodes_attr_class ON nodes
  USING GIN ((attributes->'class'));

-- jsonb_path_ops (smaller index, only supports @>)
CREATE INDEX idx_nodes_attributes_path ON nodes
  USING GIN (attributes jsonb_path_ops);
```

### Partial Indexes

```sql
-- Only index active records (huge savings for soft-delete tables)
CREATE INDEX idx_active_nodes ON nodes(universe_id, node_kind)
  WHERE archived_at IS NULL;

-- Only index canonical records
CREATE INDEX idx_canonical_nodes ON nodes(universe_id)
  WHERE is_canonical = true AND archived_at IS NULL;
```

### Unique Constraints

```sql
-- Unique name per universe (only for active records)
CREATE UNIQUE INDEX idx_unique_node_name
  ON nodes(universe_id, node_kind, name)
  WHERE archived_at IS NULL;
```

---

## Query Optimization

### EXPLAIN ANALYZE

```sql
-- Always use ANALYZE for actual execution stats (not just plan)
EXPLAIN (ANALYZE, BUFFERS, FORMAT TEXT)
SELECT * FROM nodes
WHERE universe_id = '...' AND node_kind = 'character'
  AND archived_at IS NULL;

-- Key metrics to watch:
-- Seq Scan → needs index
-- Rows Removed by Filter → partial index candidate
-- Buffers: shared hit vs read → cache effectiveness
-- Sort Method: external merge → needs work_mem increase
```

### Common Optimizations

```sql
-- Avoid SELECT * — specify columns
SELECT id, name, node_kind FROM nodes WHERE ...;

-- Use EXISTS instead of IN for subqueries
SELECT * FROM nodes n
WHERE EXISTS (
  SELECT 1 FROM relations r
  WHERE r.source_node_id = n.id AND r.relation_kind = 'parent_of'
);

-- Pagination with keyset (not OFFSET)
SELECT * FROM nodes
WHERE universe_id = $1 AND created_at < $2
ORDER BY created_at DESC
LIMIT 20;

-- Batch JSONB updates (not one field at a time)
UPDATE nodes
SET attributes = attributes || '{"class": "wizard", "level": 5}'::jsonb
WHERE id = $1;
```

---

## JSONB Patterns

### Query Operators

```sql
-- Containment (@>)
SELECT * FROM nodes WHERE attributes @> '{"class": "wizard"}';

-- Key existence (?)
SELECT * FROM nodes WHERE attributes ? 'alignment';

-- Path access (->>, ->)
SELECT attributes->>'class' AS class FROM nodes;
SELECT attributes->'stats'->'strength' AS str FROM nodes;

-- Path query (jsonb_path_query)
SELECT * FROM nodes
WHERE jsonb_path_exists(attributes, '$.stats.strength ? (@ > 15)');
```

### JSONB Mutation

```sql
-- Set/update field
UPDATE nodes SET attributes = jsonb_set(attributes, '{class}', '"wizard"');

-- Deep set
UPDATE nodes SET attributes = jsonb_set(attributes, '{stats,strength}', '18');

-- Remove key
UPDATE nodes SET attributes = attributes - 'temporary_field';

-- Merge (||)
UPDATE nodes SET attributes = attributes || '{"new_key": "value"}'::jsonb;
```

---

## Useful Extensions

```sql
-- UUID generation (built-in PG 13+)
SELECT gen_random_uuid();

-- Full-text search
CREATE INDEX idx_nodes_fts ON nodes
  USING GIN (to_tsvector('english', name || ' ' || COALESCE(attributes->>'description', '')));

-- pg_trgm for fuzzy search
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE INDEX idx_nodes_name_trgm ON nodes USING GIN (name gin_trgm_ops);
SELECT * FROM nodes WHERE name % 'wizrd';  -- Fuzzy match

-- PostGIS for spatial data
-- pgvector for embeddings
```

---

## Supabase-Specific

```sql
-- Supabase auth helpers (available in RLS policies)
auth.uid()          -- Current user UUID
auth.role()         -- 'authenticated' | 'anon' | 'service_role'
auth.jwt()          -- Full JWT payload
auth.email()        -- User email

-- Realtime (auto-enabled per table)
ALTER PUBLICATION supabase_realtime ADD TABLE nodes;

-- Storage policies follow same RLS pattern
CREATE POLICY "Users upload own files"
  ON storage.objects FOR INSERT
  WITH CHECK (auth.uid()::text = (storage.foldername(name))[1]);
```
