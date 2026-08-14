---
name: architect-review
description: Comprehensive protocol for architectural code reviews, API contract validation, performance auditing, security checks, and design evaluations.
---

# Architectural Review Protocol

This skill provides a structured framework for conducting senior architectural reviews on codebase modifications, component designs, and system integrations.

## 1. System Architecture & Module Boundaries
- **Separation of Concerns**: Ensure domain business logic, presentation layers, and data access layers remain cleanly decoupled.
- **Dependency Graph**: Audit imports and dependencies to prevent cyclic references and unintended tight coupling between disparate modules.

## 2. API Contract & Interface Integrity
- **Contract Verification**: Search and verify all invocation sites when modifying public function signatures, data structures, or component props.
- **Backward Compatibility**: Ensure non-breaking changes and maintain explicit deprecation paths for modified public APIs.

## 3. Performance & Scalability Audit
- **Execution Paths**: Identify potential blocking operations on main threads or event loops, unnecessary re-renders, and redundant network roundtrips.
- **Resource Management**: Check for unclosed streams, memory leaks, unindexed database queries, and missing connection pooling.

## 4. Resilience & Defensive Engineering
- **Boundary Validation**: Ensure all external inputs, webhooks, user inputs, and API responses are sanitized and validated against schemas.
- **Failure Isolation**: Verify graceful degradation, appropriate retry strategies with backoff, and fallback handling when downstream dependencies fail.

## 5. Structured Review Output
When performing an architectural review, present feedback using the following structure:
1. **Critical Blockers**: Security vulnerabilities, breaking API changes, or severe performance risks requiring immediate resolution.
2. **Architectural Improvements**: Refactoring opportunities, decoupling suggestions, or code organization enhancements.
3. **Verification & Test Strategy**: Specific integration tests, load tests, or edge-case validations required before merging.
