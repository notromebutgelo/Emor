---
name: git-commit-formatter
description: Conventional Commits specification: standardized commit types, imperative mood, subject length rules, body wrapping, and breaking change footers.
---

# Git Commit Formatter Protocol

This skill enforces the Conventional Commits specification for clean, readable, and machine-parsable commit histories.

## 1. Commit Message Structure

```
<type>(<scope>): <subject>

[optional body]

[optional footer(s)]
```

### Example Commit Messages:
- `feat(auth): add JWT token refresh endpoint`
- `fix(cart): prevent negative quantity values`
- `refactor(db): optimize user query indexing`
- `docs(api): update Swagger endpoint annotations`
- `test(order): add edge-case unit tests for discount calculations`

## 2. Commit Types Matrix

| Type | Purpose | Example |
| :--- | :--- | :--- |
| `feat` | Adding a new feature | `feat(ui): add dark mode theme toggle` |
| `fix` | Fixing an identified bug | `fix(api): handle null response payloads` |
| `refactor` | Code change without fixing bugs or adding features | `refactor(parser): extract token validation helper` |
| `docs` | Documentation edits only | `docs(readme): add local setup instructions` |
| `test` | Adding or updating unit/integration tests | `test(user): add coverage for password reset` |
| `chore` | Build tasks, package upgrades, or repo maintenance | `chore(deps): bump express from 4.17 to 4.18` |
| `perf` | Performance improvement | `perf(search): cache query results in Redis` |
| `ci` | CI/CD pipeline changes | `ci(github): add automated test action workflow` |

## 3. Formatting Rules

1. **Imperative Mood**: Use imperative mood in the subject line ("add" not "added", "fix" not "fixes").
2. **Subject Constraints**:
   - Limit subject line to 50 characters or less.
   - Start with a lowercase letter.
   - Do not end with a period.
3. **Body Guidelines (When Required)**:
   - Wrap body text at 72 characters per line.
   - Explain *what* changes were made and *why*, rather than *how*.
4. **Breaking Changes & Footers**:
   - Flag breaking changes in the footer starting with `BREAKING CHANGE: <description>`.
   - Reference related issues (e.g. `Fixes #42` or `Closes #108`).
