---
name: ynodus-ui-visual-audit
description: Audit yNodus in a real browser, from timeline, results and CSV to research workspaces. Use for rendered UI QA, desktop and mobile task flows, interaction feedback, focus and state restoration, chart interpretation, accessibility, web quality or comparison of review methods.
---

# yNodus UI audit

Read the relevant sections of [PRODUCT.md](../../../PRODUCT.md) and [DEVELOPMENT.md](../../../DEVELOPMENT.md) before choosing expected behavior. When the local harness is present, follow its browser lifecycle and validation rules.

1. State the task a reader is trying to accomplish. Identify the committed query, local display controls and expected result before interacting. Use a current production build and a real browser. Exclude builds, captures and tool downloads from commits. Use synthetic or public aggregate evidence with no sample identifiers.
2. Select the appendices below. For a full UI review, apply the scenario matrix and interaction review to each applicable surface in English and Russian on desktop and a touch-sized mobile viewport. Start with timeline, results and CSV, then exercise the profile, country overview, branch and comparison journeys. Add widths, engines or input modes when they affect the finding. For a focused review, select the smallest representative states that exercise the change.
3. Keep the product reading intact. Tables contain Formed branches and optional Crossing edges from one committed query. Density supplies time context and compares a full interval with the exact search window. Table filters are local and export includes both complete filtered sets. Verify calculations through known counts and selection state. Verify interpretation at actual rendered size with screenshots and interaction.
4. Record the evidence, user impact, affected environment and proposed fix. If fixes were requested, retest the affected states and nearby transitions. Reuse evidence while the build inputs and environment remain unchanged.

## Appendices

- [Scenario matrix](references/scenario-matrix.md) for product walkthroughs, browser UAT, state transitions and CSV reconciliation.
- [Interactions, task flows and state](references/interaction-and-state-review.md) for Interaction Design, UX Flow Skills and Product Design and UX, including dismissal order, focus, recovery and re-entry.
- [Visual and chart review](references/visual-and-chart-review.md) for rendered design critique, geometry and chart interpretation.
- [Accessibility and web quality](references/accessibility-and-web-quality.md) for keyboard, touch, accessible names, scanner triage and performance measurements.
- [Benchmark and report](references/benchmark-and-report.md) for independent attribution, overlap, unique findings and retest evidence.

Keep the broader repository bug review under its own applicable workflow. Run external tools only when they materially improve the requested pass. The appendices also support a browser-first review with the existing project checks.
