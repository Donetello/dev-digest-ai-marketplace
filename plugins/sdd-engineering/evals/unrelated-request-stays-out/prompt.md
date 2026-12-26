---
tags: [smoke, negative]
max_turns: 6
allowed_tools: [Read, Glob, Grep, Skill, Agent]
---

In this function rename `x` to `total` and show me the result:

const sum = (a) => { let x = 0; for (const n of a) x += n; return x; };
