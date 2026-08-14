---
name: improve-codebase-architecture
description: Systematic workflow for analyzing, auditing, and refactoring existing codebase architecture into modular, maintainable, and testable designs.
---

# Improve Codebase Architecture Protocol

This skill provides a systematic strategy for auditing, decoupling, and refactoring software architecture without introducing regressions.

## 1. Architectural Discovery & Audit

1. **Map Entry Points & Dependency Flow**: Trace request paths from API/CLI entry points down through business logic to persistence layers.
2. **Detect Code Smells & Anti-Patterns**:
   - **God Objects / Monolithic Classes**: Classes or modules exceeding single-responsibility boundaries.
   - **Circular Dependencies**: Interdependent modules causing tight coupling.
   - **Leaky Abstractions**: Infrastructure details (SQL queries, HTTP headers) leaking into domain entities.
   - **Duplicated Logic**: Domain rules scattered across multiple controllers or components.

## 2. Test Safety Net First

- Before modifying existing component boundaries or refactoring legacy code, verify or write integration tests covering the existing behavior.
- Ensure regression test suites pass reliably before initiating any refactoring step.

## 3. Incremental Refactoring Execution

- **Avoid "Big Bang" Rewrites**: Use incremental pattern strategies (e.g. Strangler Fig Pattern) to replace legacy modules piece by piece.
- **Interface Extraction**: Define explicit interfaces between components to decouple callers from concrete implementations.
- **Dependency Injection**: Pass dependencies explicitly rather than hardcoding static instantiations within domain logic.
- **Layer Separation**: Organize the codebase into clean layers:
  - `domain`: Pure business rules and entities.
  - `application`: Use cases, orchestrations, and service interfaces.
  - `infrastructure`: Database drivers, external API clients, filesystem adapters.

## 4. Verification & Validation

- Run unit, integration, and linter suites after every refactoring phase.
- Use codebase search to verify that all consuming call sites have been updated cleanly.
