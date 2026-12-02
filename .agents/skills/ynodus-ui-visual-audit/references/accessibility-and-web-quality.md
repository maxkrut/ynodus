# Accessibility and web quality

## Accessibility

- Capture the same significant app states with keyboard and touch. Check initial focus, visible focus, direct navigation to result headings, slider actions, dialogs and return focus. Exercise keyboard dismissal and scrolling past the chart with touch. Compare CSS-pixel hit areas to the project contract after app scaling.
- Inspect the accessibility tree. Confirm that names contain visible text, status changes stay understandable, headings identify the actual destinations, visually dimmed encodings have another cue and error recovery is reachable. Check reflow, representative zoom and actual text/foreground contrast against the resolved background.
- Use an available accessibility engine for named states and record its version and rule IDs. Follow up results in the browser. The scan covers its inspected DOM and rules. Screen-reader behavior, discoverability, the touch gesture and chart interpretation require separate checks.

## Web quality

- Measure a release build on explicit desktop and mobile profiles. Record browser and Lighthouse versions, build, cold or warm conditions, throttling and runs. Inspect Lighthouse performance, accessibility and best practices where they apply. Pair scores with exact metrics and the problematic resource, state or interaction.
- Use representative data and separate load from query/filter work. Inspect console and network through initial render, errors, route changes and interaction recovery. Record blocked or out-of-scope checks and changed prerequisites so later runs are comparable.
- Use external scanners from an existing runtime or isolated tooling when authorized. Preserve raw audit evidence outside the checkout and keep tool-specific warnings distinct from user-visible findings.

Methods adapted from [AccessLint Accessibility Audit](https://github.com/AccessLint/skills/blob/main/plugins/accesslint/skills/accessibility-audit/SKILL.md), [Web Quality Audit](https://github.com/addyosmani/web-quality-skills/blob/main/skills/web-quality-audit/SKILL.md) and [WCAG 2.2](https://www.w3.org/TR/WCAG22/).
