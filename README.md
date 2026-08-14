# Emor - Private Life OS

A private, local-first desktop workspace for notes, tasks, calendar events, personal records, and—later—secure credentials.

The visual direction is a calm, compact productivity interface with monospace typography, pale blue-gray highlights, thin borders, minimal shadows, and a dark custom title bar.

> Status: Planning and foundation

## What to build first

Do not begin by building every screen in the inspiration images.

Start in this order:

1. Confirm the small MVP below.
2. Create the project shell and folder structure.
3. Reproduce the visual system and main navigation.
4. Build Notes completely as the first working module.
5. Add Tasks, Calendar, search, and backups.
6. Add the credential vault only after the security design is reviewed and tested.

Your first milestone is not “finish the Life OS.” It is:

> Open the desktop app, navigate between screens, create a note, close the app, reopen it, and find the note still there.

## MVP scope

### Include

- Local lock screen
- Dashboard shell
- Notes with folders and tags
- Tasks with due dates, priorities, and statuses
- Calendar showing task deadlines
- Favorites
- Global search
- Settings
- Local database
- Manual encrypted backup and restore

### Add later

- Credential vault
- Password generator
- TOTP codes
- Income tracker and charts
- Recurring tasks
- Attachments
- Notifications
- Cloud synchronization
- Mobile companion
- AI features

Keeping these out of the first release prevents security, synchronization, and feature complexity from blocking a usable app.

## Recommended stack

| Area | Choice |
| --- | --- |
| Desktop | Tauri 2 |
| UI | React + TypeScript + Vite |
| Styling | Tailwind CSS |
| Components | Radix UI primitives or shadcn/ui |
| Icons | Lucide React |
| Local data | SQLite |
| Native data layer | Rust + SQLx |
| Validation | Zod |
| Forms | React Hook Form |
| Async data | TanStack Query |
| UI state | Zustand |
| Notes editor | Tiptap |
| Search | SQLite FTS5 |
| Dates | date-fns |
| Charts | Recharts |
| Tests | Vitest, React Testing Library, Playwright |
| Secret key storage | Tauri Stronghold or the operating-system keychain |

Use React with Vite instead of Next.js. This is an offline desktop application and does not need server rendering or SEO.

## Visual direction

### Typography

- Headings, navigation, values, and buttons: **Geist Mono**
- Descriptions and long-form content: **Inter**
- Code blocks: **JetBrains Mono**

The exact font in the reference images cannot be confirmed from screenshots. Geist Mono is the closest practical starting point.

### Color tokens

```css
:root {
  --background: #fbfbfa;
  --surface: #ffffff;
  --surface-muted: #f3f5f5;
  --surface-selected: #dfe7eb;
  --text-primary: #262a2c;
  --text-secondary: #73797c;
  --text-muted: #9ca1a4;
  --border: #e5e8e9;
  --border-strong: #cdd3d5;
  --accent: #3f7894;
  --accent-hover: #32677f;
  --success: #678b7b;
  --warning: #c99c3e;
  --danger: #cc6666;
}
```

### Layout rules

- Title bar: 36–40 px
- Main sidebar: 200–216 px
- Secondary list panel: 240–260 px
- Page padding: 20–24 px
- Control height: 34–38 px
- Card radius: 10–14 px
- Borders: 1 px, low contrast
- Shadows: only for floating menus and dialogs
- Animation: subtle, approximately 120–200 ms

Use color mainly for selection, status, priority, and warnings. Let spacing and borders establish hierarchy.

## High-level architecture

```text
React UI
  -> typed feature services
    -> narrow Tauri commands
      -> Rust application services
        -> SQLite / encrypted fields
        -> protected key storage
        -> attachment directory
        -> encrypted backups
```

The frontend handles presentation and temporary UI state. Rust handles database access, encryption, backups, secret operations, and restricted filesystem access.

Avoid exposing generic commands such as `run_sql` or `read_any_file` to the frontend. Prefer narrow operations such as `create_note`, `complete_task`, and `create_backup`.

## Proposed project structure

```text
private-life-os/
├── src/
│   ├── app/                 # router, providers, application entry
│   ├── components/
│   │   ├── ui/              # reusable primitives
│   │   └── layout/          # title bar, sidebar, page shell
│   ├── features/
│   │   ├── dashboard/
│   │   ├── notes/
│   │   ├── tasks/
│   │   ├── calendar/
│   │   ├── search/
│   │   ├── settings/
│   │   └── vault/           # later phase
│   ├── hooks/
│   ├── lib/
│   ├── stores/
│   ├── styles/
│   └── types/
├── src-tauri/
│   ├── src/
│   │   ├── commands/
│   │   ├── database/
│   │   ├── domain/
│   │   ├── repositories/
│   │   └── services/
│   ├── migrations/
│   └── capabilities/
├── tests/
├── AGENTS.md
└── README.md
```

Organize code by feature. Do not create a large shared `components` folder containing business-specific components from unrelated modules.

## Initial data model

Start with:

```text
folders
tags
notes
note_tags
tasks
task_tags
settings
activity_logs
backup_records
```

Every important record should include:

```text
id
created_at
updated_at
archived_at
version
```

Use UUIDs or ULIDs and database migrations from the beginning. Prefer soft deletion for notes and tasks.

## Security rules

The credential vault is a separate security milestone, not an ordinary CRUD screen.

- Never store passwords or encryption keys in plaintext.
- Never include secrets in logs, analytics, crash reports, URLs, or notifications.
- Keep database and filesystem access behind narrow Tauri commands.
- Grant only required Tauri capabilities.
- Derive master-password keys using Argon2id with a unique salt.
- Use authenticated encryption for sensitive fields.
- Store protected key material in Stronghold or the OS keychain.
- Clear copied secrets from the clipboard after a short interval.
- Lock the vault after inactivity.
- Encrypt and validate backups before calling them successful.
- Do not invent custom cryptographic algorithms.

Before real credentials are stored, perform a dedicated security review of the threat model, key lifecycle, clipboard handling, memory exposure, export flow, and backup restoration.

## Development stages

### Stage 0 — Decisions

- Confirm Windows, macOS, or both.
- Confirm the MVP list.
- Choose the application name.
- Decide where local data and backups will live.

### Stage 1 — Environment and shell

- Install Node.js LTS, Rust, and platform-specific Tauri prerequisites.
- Scaffold Tauri + React + TypeScript + Vite.
- Configure formatting, linting, and tests.
- Add the custom title bar, sidebar, routing, fonts, and design tokens.
- Create empty routes for Dashboard, Notes, Tasks, Calendar, and Settings.

**Done when:** the packaged desktop app opens and navigation works.

### Stage 2 — Notes vertical slice

- Add SQLite and migrations.
- Create note repository and typed Tauri commands.
- Build note list and editor.
- Add create, edit, autosave, archive, folders, and tags.
- Confirm persistence after restart.
- Add basic tests.

**Done when:** Notes works end to end without temporary mock data.

### Stage 3 — Tasks and calendar

- Build tasks using the same repository and command patterns.
- Display due tasks on the calendar.
- Add priorities, statuses, filters, and overdue indicators.

### Stage 4 — Search and backup

- Add global search with SQLite FTS5.
- Add manual backup, validation, restore preview, and recovery testing.

### Stage 5 — Dashboard and polish

- Build dashboard summaries from real module data.
- Add keyboard shortcuts, empty states, accessibility, error handling, and loading states.

### Stage 6 — Vault

- Write the threat model.
- Implement key derivation and protected key storage.
- Encrypt credential fields.
- Add auto-lock and safe clipboard behavior.
- Review and test before using real accounts.

## Agent instructions

Place the following principles in the project-level `AGENTS.md` or include them when prompting a coding agent:

```markdown
# Agent Working Agreement

## Product principles
- Build a private, local-first desktop Life OS.
- Preserve offline functionality; do not add cloud dependencies without approval.
- Keep the current milestone small and fully working before adding modules.
- Match the design tokens and interaction patterns documented in README.md.

## Engineering rules
- Inspect existing code and tests before editing.
- Reuse established components and patterns.
- Organize business logic by feature.
- Keep native access behind narrow, typed Tauri commands.
- Validate external input at the command boundary.
- Add a database migration for every schema change.
- Never log secrets or personal note contents.
- Do not weaken permissions or encryption to make a feature easier.
- Do not add a dependency when the existing stack can reasonably solve the task.

## Delivery rules
- State the intended change before implementation.
- Make the smallest coherent change.
- Run relevant formatting, type checks, tests, and build checks.
- Report files changed, checks run, and remaining risks.
- Stop and ask when a security decision, destructive migration, or major scope change is required.
```

## Reusable agent skills

These are focused prompt modules. Give an agent only the skill needed for the current task.

### 1. Plan a vertical slice

```text
Act as the feature planner for Private Life OS. Read README.md and inspect the current repository. Plan the smallest end-to-end vertical slice for [FEATURE]. Include user behavior, UI states, data model changes, Tauri commands, validation, tests, and a definition of done. Reuse current patterns. Do not implement, add future features, or redesign unrelated modules. Flag any security-sensitive decision.
```

Use this before implementing a module.

### 2. Implement one approved slice

```text
Act as the implementation agent for Private Life OS. Read README.md, AGENTS.md, the approved feature plan, and relevant existing code. Implement only the approved slice. Preserve the local-first architecture and design tokens. Use narrow typed Tauri commands, validate inputs, add migrations when needed, and add focused tests. Run formatting, type checks, relevant tests, and the build. Report changed files, verification results, and unresolved risks.
```

Use this only after the plan is accepted.

### 3. Review UI consistency

```text
Act as the UI consistency reviewer for Private Life OS. Compare the changed interface with the design rules in README.md. Review typography, spacing, borders, colors, states, keyboard behavior, responsive resizing, accessibility, empty states, errors, and loading behavior. Identify specific deviations with file references and recommended fixes. Do not change code unless asked.
```

Use this after completing a screen.

### 4. Review privacy and security

```text
Act as a defensive security reviewer for Private Life OS. Examine only the proposed or changed code. Check trust boundaries, Tauri capabilities, input validation, database access, encryption usage, key storage, logs, clipboard behavior, backups, exports, and secret lifetime. Rank findings by severity and explain a concrete fix. Never request real secrets, weaken controls, or claim the system is secure without evidence.
```

Use this before merging security-sensitive changes, especially the vault and backup modules.

## Prompt pattern for daily development

Use this compact format:

```text
Goal: [one observable outcome]
Context: Read README.md and AGENTS.md. Relevant area: [paths]
In scope: [short list]
Out of scope: [short list]
Constraints: local-first, preserve existing patterns, no unrelated refactors
Verification: [tests/checks that must pass]
Deliverable: implementation plus a concise change and risk summary
```

Example:

```text
Goal: A user can create a plain-text note and see it after restarting the app.
Context: Read README.md and AGENTS.md. Relevant areas: src/features/notes and src-tauri/src.
In scope: notes migration, create/list/update commands, notes list, basic editor, persistence test.
Out of scope: rich text, attachments, backlinks, sync, vault.
Constraints: local-first, typed commands, no mock persistence.
Verification: formatting, TypeScript checks, Rust checks, relevant tests, packaged app smoke test.
Deliverable: working vertical slice and concise summary.
```

## First development session

Do only these tasks:

1. Confirm the MVP and target operating systems.
2. Scaffold Tauri + React + TypeScript + Vite.
3. Add linting, formatting, and test commands.
4. Create the project folders.
5. Add fonts and design tokens.
6. Build the custom title bar, sidebar, and empty routes.
7. Package and open the application once.

Stop there. The second session should build the Notes vertical slice.

## Definition of done

A feature is complete when:

- Its intended user flow works end to end.
- Data persists correctly after restart.
- Empty, loading, validation, and error states exist.
- Keyboard navigation works for primary actions.
- Relevant tests pass.
- Formatting, TypeScript, Rust, and build checks pass.
- No secrets or personal content appear in logs.
- Documentation changes when architecture or behavior changes.

## Guiding principle

Build one small, real workflow at a time:

> shell → notes → tasks → calendar → search → backups → dashboard → vault

The architecture should support future modules, but the code should solve only the current milestone.
