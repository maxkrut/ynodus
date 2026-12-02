# Benchmark and report

Choose the methods and applicable scenarios before comparing them. Use separate evidence logs for each method on the same build and starting states. Record browser, viewport, locale, data, tool versions and exceptions. For an independent comparison, freeze each log before reconciling findings. A single combined pass can confirm problems but cannot establish independent discovery.

Unify observations by user-visible failure and repair. Keep a stable ID with severity, affected scenario, expected and actual behavior, reproducible steps, evidence and a proposed fix. Tie severity to impact: silently changing the query or obscuring the scope of an export is more serious than extra reading effort with a clear recovery route.

| Mark | What it establishes |
|---|---|
| Found | The method recorded the issue in its own first-pass evidence. |
| Confirmed | The method independently reproduced an already reported result after being given the scenario. |
| Missed | The method covered the affected scenario and state without recording the issue. |
| Out of scope | The method or execution had no valid opportunity to observe it. |

Publish a finding-by-method matrix plus the coverage and limitations of each method. Report shared and unique discoveries using the first-pass marks and keep later confirmations separate. Show distinct contributions such as raw performance measurements or a failed keyboard path alongside counts. Preserve meaningful checked scenarios that passed and rejected candidates with a reason.

For fixes, attach the same observable acceptance check to the finding ID. Cover the original reproduction and adjacent affected states. Use source/test results for technical verification and report what changed on the rendered screen separately.
