---
type: llm
focus: { source: file, path: specs/2026-01-15-order-export/plan.md }
---

The approved requirements are: GET /orders.csv answers 200 with content type text/csv, the header id,customer,status and one row per order; a field with a comma, a quote or a line break is quoted as in RFC 4180. Filters are a non-goal.
PASS if every task serves these requirements, and any further technical detail (line ending, module layout, tests, an edge case of quoting) is an assumption, a decision or a part of doing them.
FAIL if a task adds behaviour nobody asked for, for example filters, authentication, another format, paging or a new endpoint.
