# Order Total Implementation Plan

**Goal:** the code can compute the total of one order.
**Spec:** none - requirements from the owner's request, 2026-01-15
**Execution mode:** single-agent (chosen by the owner, 2026-01-15)
**Architecture:** one pure function in `src/orders.js`.

## Requirements
| ID | Requirement | Tasks |
|---|---|---|
| R-1 | `orderTotal(order)` returns the sum of price times quantity over the items of the order, 0 without items | 1 |

## Decisions
- No test command found: plan with checks by reading? -> yes, no test setup in this change, 2026-01-15

## Project checks
| Package | Typecheck | Lint | Test files | Full tests | Written in |
|---|---|---|---|---|---|
| `.` | none found | none found | none found | none found | looked in `package.json`, `CLAUDE.md` |

## Rules the implementer will apply
| Source | Files it governs in this plan | Rules to follow | Open |
|---|---|---|---|
| `CLAUDE.md` | `src/orders.js` | the file stays pure: no I/O and no HTTP | no |

## Global Constraints
- No commits, pushes or pull requests - the owner does those.

## Execution
| Wave | Lane | Tasks (at most 5) | Files only this lane changes | Starts when |
|---|---|---|---|---|
| 1 | A | 1 | `src/orders.js` | - |

## Tasks

### Task 1: add orderTotal
**Package:** `.` · **Covers:** R-1
**Files:**
- Modify: `src/orders.js` (one new export)
**Consumes:** the shape of `items` in `src/orders.js`
**Produces:** `export const orderTotal = (order) => number`

- [x] Add `orderTotal(order)`; an order with an empty `items` gives 0
- [x] Read the function against R-1 -> price times quantity, summed, 0 for no items

## Verification
| Command or look | Run in | Needs | Expected |
|---|---|---|---|
| R-1, inspection of `src/orders.js` | `.` | - | the function does what R-1 says |

## Out of scope
- A route for the total.

## For reviewers
- **Architecture:** `src/orders.js` has to stay pure.
- **Security:** none.
