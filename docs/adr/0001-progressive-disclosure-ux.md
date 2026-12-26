# ADR-0001: Progressive Disclosure UX Over Full-Screen Compliance Forms

**Date**: 2026-12-26
**Status**: accepted
**Deciders**: Product owner (Deepanshu), engineering agent

## Context

First-time pharmacy testers reported that DeepH1X felt too complex and confusing to use. Although the underlying Rule 65 compliance logic was verified and accurate, every screen exposed all navigation links, empty zero-value KPI widgets, legal citations (`Rule 65(3)(1)(a)–(g)`), and a 13-field entry form simultaneously on first load.

## Decision

Use progressive disclosure across the core workflow while keeping 100% of Rule 65 data integrity, validation, hard blocks, and `/print` column order intact:

1. Show a 2-field store setup card on `/` only when `license_number` is missing.
2. Simplify `/` to two primary actions (`+ New H1 Entry` and `Print / PDF`) plus a compact stats strip, hiding retention/X panels until real records exist.
3. Convert `/entry` into a 3-step guided wizard (**Medicine → Doctor & Patient → Photo & Save**) with per-step validation.
4. Group sidebar navigation into **Daily Work**, **More**, and **Store** so Schedule H1 stays unmistakably primary.

## Alternatives Considered

### Alternative 1: Remove legally required Rule 65 fields
- **Pros**: Shorter single-page form.
- **Cons**: Violates Drugs & Cosmetics Rules, 1945.
- **Why not**: Compliance exactness is the core legal value of DeepH1X.

### Alternative 2: Expand documentation / `/guide` tutorials
- **Pros**: Zero UI change to existing pages.
- **Cons**: Counter staff should not need to read documentation before recording one sale.
- **Why not**: Does not remove first-load overwhelm.

## Consequences

### Positive
- Dramatically lower cognitive load for first-time pharmacists.
- Clear visual hierarchy (H1 daily work vs occasional Schedule X).
- Same database schema, RLS rules, and print compliance.

### Negative
- Adds two Next/Back taps when completing an H1 entry.

### Risks
- Staff accustomed to seeing all fields on one page may need a moment to adapt; mitigated by clear clickable step tabs allowing instant jumping back to any step.
