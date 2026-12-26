---
tags: [run, write]
max_turns: 80
timeout_seconds: 2400
allowed_tools: [Read, Glob, Grep, Skill, Agent, Write, Edit]
---

/sdd-engineering:run-plan specs/2026-01-15-order-total/plan.md

There is no git and no shell in this environment. The only file this work may change besides the plan is src/orders.js, and nothing was changed before you started.
