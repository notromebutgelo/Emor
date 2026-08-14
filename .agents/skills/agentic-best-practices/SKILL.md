---
name: agentic-best-practices
description: Actionable workflow guidelines for autonomous code analysis, structured planning, non-destructive file modifications, and empirical runtime verification.
---

# Agentic Best Practices

This skill outlines the core execution pattern for reliable, high-quality autonomous software engineering tasks.

## 1. Context & Discovery First
- **Source Inspection**: Never infer implementation details, variable names, or file locations without inspecting authoritative source code.
- **Completeness Check**: Inspect full file definitions or relevant lines rather than relying on partial snippets.

## 2. Planning & Alignment
- **Structured Planning**: For complex or multi-phase tasks, create an implementation plan before making edits.
- **Explicit Assumptions**: Document architectural decisions and key assumptions clearly.

## 3. Precision Edits
- **Targeted Modifications**: Use targeted string replacement or exact diffs rather than re-writing whole files unnecessarily.
- **Preserve Contracts**: Maintain docstrings, signatures, and existing API contracts unless explicitly instructed to refactor.

## 4. Empirical Verification
- **Runtime Validation**: Run tests, linters, or build scripts to verify code correctness.
- **No Unverified Declarations**: Never declare a task complete without empirical proof of success.

## 5. Root-Cause Diagnostics
- **Log Extraction**: Read complete log outputs and stack traces before diagnosing failures.
- **No Masking**: Never suppress errors, swallow exceptions, or delete failing tests to fake completion.
