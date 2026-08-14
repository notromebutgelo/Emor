---
name: andrej-karpathy-skill
description: Andrej Karpathy's engineering principles: baseline-first, overfitting single batches, data-centric inspection, explicit zero-magic code, and step-by-step iteration.
---

# Andrej Karpathy Engineering & Debugging Principles

This skill incorporates Andrej Karpathy's foundational software engineering and neural network development principles into agentic workflows.

## 1. Start with Baselines & Simple Prototypes
- **Simple End-to-End Pipeline**: Build the simplest working baseline first (e.g. constant baseline, dummy outputs, minimal script).
- **Verify Execution Early**: Validate the pipeline end-to-end before adding structural complexity, scaling model parameters, or expanding datasets.

## 2. Overfit a Single Small Batch First
- **Sanity Check Capacity**: Before running full training loops or complex data pipelines, verify that the code can overfit a tiny batch (1–4 samples) to near-zero loss or perfect accuracy.
- **Isolate Pipeline Bugs**: If a system cannot overfit a single sample, there is a fundamental bug in loss calculation, data alignment, or tensor operations.

## 3. Visualize & Inspect Raw Data
- **Direct Data Inspection**: Print and inspect raw data inputs, shapes, tokens, images, or metadata directly before passing them to complex functions.
- **Catch Subtle Artifacts**: Look for label mismatches, off-by-one errors, zero-padding issues, and unexpected normalization constants early.

## 4. Explicit Code ("Zero Magic")
- **Readable & Direct Logic**: Prefer explicit, self-contained code over opaque frameworks or excessive abstractions.
- **Lean Dependencies**: Keep dependencies minimal and ensure full understanding of the mathematical and computational mechanics under the hood.

## 5. Iterative Debugging & Empirical Validation
- **Single-Variable Control**: Make small, controlled modifications one at a time.
- **Empirical Proof**: Track loss curves, gradients, runtime throughput, and memory usage deterministically after every change.
