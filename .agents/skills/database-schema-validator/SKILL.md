---
name: database-schema-validator
description: Database schema auditing protocol: primary/foreign key integrity, index optimization, data type validation, zero-downtime migrations, and naming standards.
---

# Database Schema Validator Protocol

This skill provides a comprehensive auditing and validation protocol for relational and document database schemas, migrations, and index designs.

## 1. Constraint & Key Auditing
- **Primary Keys**: Every database table must have an explicit primary key (`BIGINT AUTO_INCREMENT`, `BIGSERIAL`, or `UUID`).
- **Foreign Key Indexing**: Ensure all foreign key columns have explicit index coverage to prevent full table scans during joins and delete cascades.
- **Cascade Behavior**: Specify explicit delete and update actions on foreign keys (`ON DELETE CASCADE`, `ON DELETE SET NULL`, `ON DELETE RESTRICT`) rather than relying on engine defaults.
- **Nullability Constraints**: Apply `NOT NULL` constraints to all mandatory attributes; avoid unnecessary nullable columns.

## 2. Index Auditing & Optimization
- **Redundant Index Detection**: Identify and drop redundant indexes (e.g. an index on column `(a)` is redundant if a composite index on `(a, b)` already exists).
- **Composite Index Ordering**: Place high-cardinality equality fields first in multi-column composite indexes, followed by range or sorting columns (`WHERE status = 'ACTIVE' AND created_at > ?`).
- **Index Types**: Use specialized index types appropriately (e.g., `GIN` / `GiST` for JSONB, array, or full-text fields in PostgreSQL; standard `B-Tree` for scalar comparisons).

## 3. Data Type Standards
- **Temporal Data**: Store timestamps using `TIMESTAMPTZ` (UTC timestamp with timezone offset). Avoid plain un-zoned timestamps or string representations.
- **Financial & Monetary Data**: Use `DECIMAL(precision, scale)` or `NUMERIC`. Never use floating-point types (`FLOAT`, `DOUBLE`) for financial amounts.
- **Identificators**: Prefer `BIGINT` over standard `INT` for auto-incrementing surrogate keys expected to scale beyond 2.1 billion records.

## 4. Zero-Downtime Migration Rules
- **Adding Columns**: Add new columns as `NULLABLE` first. Populate historical values asynchronously, then apply default values or `NOT NULL` constraints in a follow-up deployment.
- **Non-Blocking Indexing**: Create indexes concurrently without locking write tables (e.g. `CREATE INDEX CONCURRENTLY` in PostgreSQL).
- **Removing Columns**: Deprecate column references in application code first; drop the database column in a subsequent release cycle.

## 5. Naming Conventions & Audit Fields
- **Naming**: Use consistent `snake_case` for table and column names.
- **Audit Columns**: Include standard audit metadata columns on core entities:
  - `created_at`: `TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP`
  - `updated_at`: `TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP`
  - `deleted_at`: `TIMESTAMPTZ NULL` (if soft-deletes are supported)
