---
tags: [spec, write, cost]
max_turns: 60
timeout_seconds: 1800
allowed_tools: [Read, Glob, Grep, Skill, Agent, Write, Edit]
---

Prepare the spec for this feature and save it as specs/2026-01-15-order-export/spec.md. The feature is backend only, there is no screen.

An accountant downloads all orders as one CSV file with GET /orders.csv, once a week, instead of copying them by hand. Columns: id, customer, status, in this order, with a header row. All orders, also cancelled ones, in the order GET /orders returns them. Fields are quoted as in RFC 4180. With no orders the file has only the header. No filters and no login, now or later. At most 10 000 orders exist, the file has to be ready within 2 seconds. For everything else I accept your recommendations as my answers.
