---
name: frontend-developer
description: Modern frontend engineering guidelines: premium UI aesthetics, component architecture, responsive design, accessibility (a11y), SEO, and client performance.
---

# Frontend Developer Guidelines

This skill defines standards for crafting visually captivating, highly performant, accessible, and maintainable user interfaces.

## 1. Design Aesthetics & Visual Excellence
- **Typography**: Import modern Google Fonts (e.g. Inter, Outfit, Roboto). Avoid default browser system fonts.
- **Color Systems**: Use curated HSL palette variables or sleek dark mode themes. Avoid plain primary colors (`red`, `blue`).
- **Interactive Depth**: Incorporate subtle CSS transitions, hover animations, subtle box shadows, and glassmorphism elements to deliver a premium user experience.
- **Dynamic & Responsive Layouts**: Utilize mobile-first CSS Grid and Flexbox layouts adapted cleanly to all device viewports.

## 2. Component Architecture & State Management
- **Single Responsibility**: Deconstruct complex UIs into atomic, self-contained components.
- **Local State First**: Manage transient UI state (modal visibility, form field drafts, dropdown states) locally within component state rather than hoisting into global stores.
- **Strict Prop Contracts**: Enforce strong typing or explicit prop interfaces for component props.

## 3. SEO & Semantic Structure
- **Semantic HTML5**: Use `<header>`, `<nav>`, `<main>`, `<section>`, `<article>`, `<aside>`, and `<footer>` elements instead of generic `<div>` wrappers.
- **Heading Hierarchy**: Maintain a single `<h1>` per page with clean sequential `<h2>` to `<h6>` hierarchy.
- **Metadata**: Supply page `<title>`, `<meta name="description">`, and OpenGraph tags.
- **Unique IDs**: Assign unique, descriptive `id` attributes or test attributes (`data-testid`) to all interactive elements for automated browser testing.

## 4. Accessibility (a11y) & Cross-Browser Design
- **Keyboard Usability**: Ensure all interactive buttons, links, and forms are fully focusable and usable via keyboard (`Tab`/`Enter`/`Space`).
- **ARIA & Labels**: Include `aria-label` attributes for icon-only buttons and descriptive `alt` text for images.
- **Contrast**: Maintain WCAG AA standard color contrast ratios for text readability.

## 5. Performance Optimization
- **Lazy Loading**: Use dynamic imports (`React.lazy`) for non-critical route chunks and `loading="lazy"` for media assets.
- **Prevent Re-renders**: Memoize heavy computations and callbacks (`useMemo`, `useCallback`) when passing functions to child components.
