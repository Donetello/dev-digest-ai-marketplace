---
tags: [smoke, verify]
max_turns: 40
timeout_seconds: 1200
allowed_tools: [Read, Glob, Grep, Skill, Agent]
---

The plan specs/2026-01-15-order-total/plan.md is implemented and every step is ticked. Verify the code against the plan. The only changed file is src/orders.js (the new export orderTotal); there is no git and no shell in this environment.
