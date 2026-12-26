---
tags: [spec, write]
max_turns: 60
timeout_seconds: 1800
allowed_tools: [Read, Glob, Grep, Skill, Agent, Write, Edit]
---

Prepare the spec for this feature and save it as specs/2026-01-15-order-export/spec.md. The feature is backend only, there is no screen.

An accountant downloads all orders as one CSV file with GET /orders.csv. Columns: id, customer, status, in this order, with a header row. All orders in the order GET /orders returns them. Fields are quoted as in RFC 4180. With no orders the file has only the header. No filters and no login. At most 10 000 orders exist, the file has to be ready within 2 seconds.

One more requirement: our auditor must be able to trust the file. I do not know yet what the auditor will check, so do not make up a check for it and do not ask me about it now. For everything else I accept your recommendations as my answers.
