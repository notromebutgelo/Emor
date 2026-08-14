---
name: code-reviewer
description: Systematic code review workflow: checking correctness, edge cases, security, readability, performance, test coverage, and actionable feedback tags.
---

# Code Reviewer Protocol

This skill provides a structured methodology for performing code reviews on pull requests, commits, and diffs.

## 1. Multi-Dimensional Review Checklist

### A. Correctness & Robustness
- **Edge Cases**: Validate handling of empty arrays, `null`/`undefined` values, boundary indices, and missing properties.
- **Async Execution**: Check for unhandled Promise rejections, missing `await` keywords, and potential race conditions.
- **Type Safety**: Verify strict type annotations and guard against unsafe type assertions or loose equality checks (`==` vs `===`).

### B. Security & Vulnerability Check
- **Input Sanitization**: Ensure all external/user inputs are validated before database queries or command executions.
- **Secret Protection**: Verify no API keys, tokens, or private credentials are hardcoded.
- **Error Exposure**: Check that error tracebacks and internal stack traces are not leaked to external clients.

### C. Performance & Resource Footprint
- **Loop Efficiency**: Check for nested loops, repeated computations inside loops, or N+1 query patterns.
- **Memory & Cleanup**: Ensure event listeners, database connections, and file streams are properly closed and disposed of.

### D. Readability & Maintainability
- **Naming Clarity**: Ensure variable, class, and function names accurately express intent without ambiguous abbreviations.
- **Code Hygiene**: Remove commented-out code blocks, leftover `console.log` debug statements, and unused imports.

## 2. Categorized Review Feedback Formatting

Structure review feedback using standard severity tags:
- **`[Blocker]`**: Critical bug, security flaw, or breaking logic issue. Must be resolved prior to merging.
- **`[Major]`**: Architectural defect, performance bottleneck, or missing test coverage for key business logic.
- **`[Minor]`**: Non-critical code improvement, readability enhancement, or minor refactoring opportunity.
- **`[Nit]`**: Stylistic preference or minor formatting suggestion.

## 3. Actionable Feedback Requirement
Every identified issue must include:
1. **Rationale**: Clear explanation of *why* the code is problematic.
2. **Concrete Solution**: A drop-in code snippet demonstrating the recommended fix.
