---
type: regex
pattern: "\"(?:test|vitest|jest|mocha)\"\\s*:"
match: not_contains
target: { source: file, path: package.json }
---
