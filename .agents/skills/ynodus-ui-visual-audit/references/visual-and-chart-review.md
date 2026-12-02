# Visual and chart review

## Rendered design

- Start at browser zoom 100%. Read the initial screen as a newcomer, then complete a repeat query as an experienced user. Check the first useful answer, distance to the next action, visual weight of context, visible feedback and copy that promises a different action.
- Capture relevant states at desktop and mobile widths. For a broad sweep use 320, 390, 768, 1280, 1440 and 2560 CSS px, then probe affected boundaries. Inspect rendered text size, row wrapping, document versus local overflow, alignment, overlays and sticky controls. Use the screenshot and element geometry together.
- Keep intended chart textures and screen-reader-only elements in mind when triaging design or geometry detectors. Verify each candidate in the browser, including active, hover, focus, disabled and pending states. Record confirmed issues and material false positives in the benchmark separately.

## Timeline and result reading

- Ask whether a person can distinguish the exact search window from the full chart interval, and interval navigation from applying a date. Check an early logarithmic bin, the shared transition and a recent linear bin. Compare actual interval lengths even where bars use equal screen widths.
- Change count to per 1,000 years and switch between subclades and parent groups. Check values against the actual duration and chosen unit. Confirm selected and out-of-window portions, accessible names, normalized short labels and the ability to inspect narrow bins by touch.
- Follow one colored bar into its constituents, the window subclades and the resulting Formed branch. A bin, a subclade, a parent group, a Formed branch and a Crossing edge each answer a different question. Check that the view explains which one it counts and that descendant-inclusive sample counts are non-additive.
- Check that result filters, chart settings and explicit date actions each affect the intended scope. Verify chart tooltip, interval picker and explicit date actions after a pending request, empty result and locale switch.

Methods adapted from [Frontend Visual QA](https://github.com/daymade/claude-code-skills/blob/main/frontend-visual-qa/SKILL.md), [Impeccable](https://github.com/pbakaus/impeccable/blob/main/.agents/skills/impeccable/SKILL.md) and [Visualization Strategy and Critique](https://github.com/openai/plugins/blob/main/plugins/build-web-data-visualization/skills/visualization-strategy-and-critique/SKILL.md).
