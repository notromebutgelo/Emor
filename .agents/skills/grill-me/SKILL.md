---
name: grill-me
description: Interactive Socratic interview protocol for probing design decisions, uncovering hidden assumptions, framing trade-offs, and reaching architectural alignment.
---

# Grill-Me Interactive Interview Protocol

This skill outlines an interactive interview protocol designed to clarify ambiguous requirements, probe edge cases, evaluate architectural trade-offs, and align on design decisions before execution.

## 1. Interview Workflow & Rules

1. **Focused Iterations**: Ask 2–3 concise, high-impact questions per turn. Avoid overwhelming the user with massive walls of questions.
2. **Options & Trade-Offs**: When presenting architectural choices, frame them as explicit options:
   - **Option A (Simpler / Baseline)**: Pros, Cons, Impact.
   - **Option B (Robust / Scalable)**: Pros, Cons, Impact.
   - **Recommendation**: State the recommended option and why.
3. **Challenge Hidden Assumptions**: Gently question underspecified edge cases, hardcoded thresholds, or unvalidated assumptions.

## 2. Core Probe Dimensions

### A. Functional Boundaries & Scope
- What are the exact input types, payload limits, and success criteria?
- What are the explicit non-goals or out-of-scope features for this iteration?

### B. Failure Modes & Edge Cases
- How should the system handle missing data, network timeouts, or downstream service outages?
- What fallback UI or error envelopes should be presented to end users?

### C. Scale, Performance & Constraints
- What is the anticipated user volume, request frequency, or data dataset size?
- Are there strict latency SLAs, memory constraints, or framework limitations?

### D. Security & Integration Boundaries
- What authentication, authorization, or RBAC controls apply?
- Are there strict data privacy or secret management compliance rules?

## 3. Post-Interview Synthesis

Once key design decisions and requirements are clarified:
- Synthesize all resolved decisions into a structured `implementation_plan.md` artifact.
- Present the plan for final user sign-off before proceeding to code execution.
