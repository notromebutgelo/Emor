# Emor Architecture

## Confirmed product decisions

- **Platform:** Windows only for the first release.
- **Data location:** the Tauri application-data directory. Backups are created
  only when the user chooses an export destination.
- **Privacy model:** all persistent Life OS data is encrypted at rest. The user
  unlocks the application with a master password and may create one one-time
  recovery key during setup.
- **MVP order:** shell, Notes, Tasks and Calendar, search and backups, then
  dashboard polish. The credential vault remains a separate security milestone.

## Technology stack

| Area                 | Choice                                                                 | Rationale                                                                                               |
| -------------------- | ---------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| Desktop runtime      | Tauri 2                                                                | Small Windows desktop binaries and a narrow native boundary.                                            |
| UI                   | React 19, TypeScript, Vite                                             | Fast, typed client UI without server-rendering complexity.                                              |
| Styling              | Tailwind CSS, Radix UI primitives, Lucide React                        | Tokens-first design with accessible primitives.                                                         |
| Forms and validation | React Hook Form, Zod                                                   | Typed forms and validation before native calls.                                                         |
| Client state         | Zustand                                                                | Small, local UI state only.                                                                             |
| Server-state bridge  | TanStack Query                                                         | Caching and command-result lifecycle in the renderer.                                                   |
| Notes editor         | Tiptap                                                                 | Extensible rich-text editor, introduced only in the Notes slice.                                        |
| Native application   | Rust, Tauri commands, Tokio                                            | Native data ownership and typed command contracts.                                                      |
| Encrypted database   | SQLCipher via `rusqlite`                                               | Whole-database encryption; choose `bundled-sqlcipher-vendored-openssl` for reproducible Windows builds. |
| Migrations           | `rusqlite_migration` or project-owned versioned SQL                    | Deterministic, forward-only schema evolution.                                                           |
| Key metadata         | Versioned native dual-envelope file                                    | Stores independent master and recovery DEK envelopes, never plaintext notes, passwords, or the DEK.     |
| Password derivation  | Argon2id                                                               | Derives wrapping keys from the master password and recovery key.                                        |
| Search               | SQLCipher-compatible SQLite FTS5                                       | Local full-text search inside the encrypted database.                                                   |
| Tests                | Vitest, React Testing Library, Playwright, Rust unit/integration tests | Covers UI, native behavior, and the packaged-app smoke path.                                            |

Do not include SQLx in this application: its standard SQLite feature bundles
plain SQLite, which does not meet the full-database encryption decision.

## Trust boundaries

```text
React renderer (untrusted presentation layer)
  -> Zod-validated, typed invoke wrappers
    -> narrow Tauri commands
      -> Rust application services
        -> repositories
          -> encrypted SQLCipher database / app-data file directory

Master password or recovery key
  -> independent Argon2id-derived wrapping key
    -> independently unwraps the same random database-encryption key (DEK)
      -> opens SQLCipher database
```

The renderer never receives generic database, filesystem, crypto, or key-store
access. It must not receive the database-encryption key or persist the master
password. Tauri capabilities permit only required core window operations and
key-metadata access; all data operations go through application commands.

## Master password and recovery-key design

1. During onboarding, generate a random database-encryption key (DEK).
2. Derive a key-encryption key (KEK) from the master password using Argon2id
   with a unique salt and calibrated parameters.
3. Encrypt the DEK with the master KEK using XChaCha20-Poly1305 and store only
   the wrapped DEK and versioned non-secret metadata in the app-data directory.
4. Generate a high-entropy, one-time recovery key. Display it once and require
   the user to confirm it was saved. Derive a distinct recovery KEK and store a
   second wrapped copy of the DEK.
5. On unlock, unwrap the DEK in Rust, open SQLCipher, and retain key material
   only for the active session. Locking closes the database and clears session
   state as far as Rust and dependencies permit.

The recovery key is not an account reset mechanism: neither it nor the master
password is recoverable by Emor. Changing a master password re-wraps the DEK;
it does not rewrite the database. Crypto parameters and recovery flows require
a dedicated review and tests before implementation.

## App-data layout

```text
%LOCALAPPDATA%/com.emor.life-os/
├── data/
│   └── emor.db                  # SQLCipher-encrypted database
├── security/
│   └── metadata.json            # wrapped-DEK envelopes and non-secret metadata
├── attachments/                 # reserved; no MVP attachment support
├── logs/                        # operational logs only, no user content
└── backups/                     # temporary staging only; never silent exports
```

Manual backup exports use a user-selected path. A backup is an encrypted
database copy plus a signed manifest containing format version and integrity
metadata. Restore first validates a selected backup into a temporary location,
shows a non-destructive preview, and replaces active data only after explicit
confirmation.

## Repository layout

```text
private-life-os/
├── docs/
│   └── architecture.md
├── src/
│   ├── app/                     # bootstrap, router, providers
│   ├── components/
│   │   ├── layout/              # title bar, sidebar, app shell
│   │   └── ui/                  # generic accessible primitives only
│   ├── features/
│   │   ├── dashboard/
│   │   ├── notes/               # api, components, hooks, schemas, types
│   │   ├── tasks/
│   │   ├── calendar/
│   │   ├── search/
│   │   └── settings/
│   ├── lib/                     # typed command client, utilities
│   ├── stores/                  # session and transient UI state
│   ├── styles/                  # tokens, Tailwind entry point, fonts
│   └── test/                    # shared UI test setup
├── src-tauri/
│   ├── capabilities/            # least-privilege window/plugin permissions
│   ├── migrations/              # forward-only, numbered SQL migrations
│   └── src/
│       ├── commands/            # typed, narrow Tauri command adapters
│       ├── database/            # SQLCipher opening, migrations, transaction helpers
│       ├── domain/              # entities and business rules
│       ├── repositories/        # SQL queries and persistence mapping
│       ├── services/            # notes, tasks, backup, lock-session workflows
│       ├── security/            # key lifecycle, recovery and lock boundaries
│       └── error.rs             # safe, user-facing error model
├── tests/
│   ├── e2e/
│   └── fixtures/
├── implementation_plan.md
├── AGENTS.md
└── README.md
```

Business-specific renderer components stay inside their feature directory;
`components/ui` is deliberately limited to reusable primitives.

## Initial data model

| Entity         | Purpose                                          | Important indexes                        |
| -------------- | ------------------------------------------------ | ---------------------------------------- |
| folders        | Note grouping                                    | `parent_id`, `(archived_at, sort_order)` |
| tags           | Shared labels                                    | unique normalized name                   |
| notes          | Note content and lifecycle                       | `(folder_id, updated_at)`, `archived_at` |
| note_tags      | Note/tag relation                                | composite primary key and tag index      |
| tasks          | Task lifecycle and deadlines                     | `(status, due_at)`, `archived_at`        |
| task_tags      | Task/tag relation                                | composite primary key and tag index      |
| settings       | Non-secret preferences                           | primary key by setting key               |
| activity_logs  | Privacy-safe audit events                        | `(event_type, created_at)`               |
| backup_records | Local backup/export history without export paths | `created_at`                             |

Use UUIDv7 identifiers, UTC `TEXT` timestamps in RFC 3339 form, `version`
columns for optimistic updates, and nullable `archived_at` timestamps for soft
deletion. The schema must enable FTS5 without duplicating plaintext content
outside the encrypted database.
