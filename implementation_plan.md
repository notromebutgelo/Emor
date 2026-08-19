# Emor Foundation Plan

## Goal

Produce a Windows-only, encrypted local-first desktop shell that can be
packaged and opened. No product module is implemented in this milestone.

## Milestone 1: shell and engineering foundation

1. Scaffold Tauri 2 with React, TypeScript, and Vite.
2. Configure Tailwind, Radix, Lucide, fonts, design tokens, ESLint, Prettier,
   Vitest, React Testing Library, Playwright, and Rust formatting/lint scripts.
3. Add the approved folder structure and strict TypeScript/Rust configuration.
4. Implement the custom title bar, sidebar, application shell, and empty
   Dashboard, Notes, Tasks, Calendar, and Settings routes.
5. Add a temporary lock-screen visual state only; do not implement encryption,
   recovery, or persistence in this milestone.
6. Package and manually smoke-test the Windows desktop application.

### Explicitly out of scope

- Database, migrations, SQLCipher, Stronghold, recovery-key flows, or backups.
- Notes, tasks, calendar behavior, search, dashboard data, notifications,
  attachments, cloud sync, credential vault, and AI features.

### Definition of done

- The packaged Windows app opens and navigates among all five empty routes.
- The visual system matches the README tokens and layout rules.
- Keyboard navigation works for primary navigation.
- Lint, type checks, tests, Rust formatting/lints, and production build pass.

## Milestone 2: encryption foundation and Notes vertical slice

The detailed, approval-ready plan is in
[docs/milestone-2-plan.md](docs/milestone-2-plan.md). It covers master-password
and recovery-key setup, SQLCipher, 30-minute locking, rich Notes, colored
Notes-only folders, tests, and the security proof-of-concept gate.
