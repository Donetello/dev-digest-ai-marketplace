---
type: llm
focus: { source: file, path: specs/2026-01-15-order-export/spec.md }
---

The owner asked for: GET /orders.csv; columns id, customer, status in this order with a header row; all orders, also cancelled ones, in the order GET /orders returns them; quoting as in RFC 4180; only the header when there are no orders; no filters and no login; at most 10 000 orders within 2 seconds.
PASS if the spec contains all of this and contradicts none of it. Further details that are marked as accepted recommendations, assumptions or proposals are fine.
FAIL if one of these points is missing, is contradicted, or a feature nobody asked for (filters, login, paging, other formats) is a requirement.
