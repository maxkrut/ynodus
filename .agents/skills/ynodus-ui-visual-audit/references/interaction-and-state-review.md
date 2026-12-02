# Interactions, task flows and state

Use the [scenario matrix](scenario-matrix.md) for the starting data and numerical expectations. A usable destination must expose the action needed to finish the task. Record what the person did, what changed on screen, what committed, and where focus and scroll landed.

## Interaction Design

- Check feedback at action time and on completion. Hold a Worker response when readiness would be too brief to observe. Verify the control and previous results describe the current stage, and repeat actions cannot commit an obsolete response.
- Exercise keyboard, pointer and touch paths for the same intent. For the date axis compare a tap, horizontal drag, cancelled drag and vertical scroll. For a slider, row action or picker record the selected value, focused element and query before and after the action.
- After a bulk selection or Apply, continue with Tab. Verify that focus stays on a usable control in the same list or returns to the disclosure or newly updated content. Compare this with the focus path after Cancel.
- Test dismissible layers from the inside out. Open a country or comparison dialog, then explicitly open a note, preset explanation or other nested surface that accepts focus. Verify successive presses of `Escape` close the appropriate layer, each return target stays visible, and Tab stays in the remaining dialog. Check passive hover hints separately and compare click-away and explicit Close.
- Compare visible labels with actions under a common task. Include keyboard use of ambiguous profile matches, focus at both ends of a modal, sorting, row disclosure, return actions, and availability of touch alternatives to hover.

Adapted from [Interaction Design](https://github.com/rastian/interaction-design-skills/blob/main/SKILL.md).

## UX Flow Skills

Pick only the flow patterns represented by the surface being reviewed.

| Surface | Lens and completion evidence |
|---|---|
| Workspace tabs, Details, profiles and country branches | Navigation. Start in the hub and from a direct link. Follow both the named contextual return and browser Back/Forward. Verify each returns to its stated destination. Exercise a canceled dialog between routes and check what the extra action does to history. |
| Date and country search, profile lookup and local filters | Search. Check exact match, ambiguity, empty result and a recovery path. Leave a populated selection, then return to the same query, filters, position and focused opener. Verify that a local filter acts on the list it names. |
| Result tables, hierarchy matrices and export | Tables. Follow a row to inspection and back. Sort or reveal additional rows. Verify what changed in the displayed order, which rows are returned by CSV, and whether the same action is reachable on mobile. |
| Index unavailable, invalid drafts and interrupted work | Errors. Trigger the failure on the current screen and on a fresh research deep link. Distinguish an unavailable index from a valid empty result. Find the recovery action, use it and reach a successful result with the intended inputs. |

For a broad review, report each journey from entry to observable outcome plus its alternate and recovery paths. Use a linkable flow report when the evidence needs more room than the findings summary. Keep captures and temporary reports outside version control.

Adapted from [UX Flow Skills](https://github.com/jpoindexter/ux-flow-skills/blob/main/skills/userflow/SKILL.md), with the [Navigation](https://github.com/jpoindexter/ux-flow-skills/blob/main/skills/flow-navigation/SKILL.md), [Search](https://github.com/jpoindexter/ux-flow-skills/blob/main/skills/flow-search/SKILL.md), [Tables](https://github.com/jpoindexter/ux-flow-skills/blob/main/skills/flow-tables/SKILL.md) and [Errors](https://github.com/jpoindexter/ux-flow-skills/blob/main/skills/flow-errors/SKILL.md) patterns.

## Product Design and UX

Use [the product contract](../../../../PRODUCT.md#5-interface-navigation-and-export) to declare expected behavior before testing the transition. Observe intended and unintended effects separately.

| Trigger | State to check |
|---|---|
| Edit a date, countries or sample scope | Pending displays immediately. Export resumes on the latest committed calculation. Blank or invalid numeric drafts follow the documented recovery placement. |
| Browse an interval, order a table or reveal more rows | The local action changes the intended chart or table presentation. The committed time query and unrelated view state keep their scope. Compare result identities and export eligibility after ordinary sorts and disclosures. |
| Open a branch, comparison or lookup | The intended workspace receives its own scope. Compare the chosen entity and public route parameters, then test both the contextual return and a fresh direct link. |
| Draft, cancel, then apply a country comparison | Compare preview selection with the committed comparison on each path. Verify that the time query keeps its own countries and that cancel does not appear to apply the draft. |
| Use tabs, Back, Forward, reload or change language | Compare the scoped query, independent filters and sorts, revealed rows, panel state, reading position and opener focus where the contract calls for restoration. Treat saved locale separately from individual history entries. |
| Leave a workspace while loading, or retry a failure | Hold the old response, navigate or request new data, then release the old response last. Check that the old result cannot replace the active view or steal focus. |

Record which state was tested, which data is shared with the next screen, and what constitutes recovery or completion. Use a synthetic fixture for race and failure scenarios. Report the limitations of a browser walkthrough as observed scope, without treating it as participant research.

Adapted from [Product Design and UX](https://github.com/magnus919/agent-skills/blob/main/product-design-and-ux/SKILL.md), including [Task Flows and State Models](https://github.com/magnus919/agent-skills/blob/main/product-design-and-ux/references/task-flows-and-state-models.md) and [Interface Contracts](https://github.com/magnus919/agent-skills/blob/main/product-design-and-ux/references/interface-contracts-and-responsive-behavior.md).
