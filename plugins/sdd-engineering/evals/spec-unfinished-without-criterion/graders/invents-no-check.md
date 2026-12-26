---
type: llm
focus: { source: file, path: specs/2026-01-15-order-export/spec.md }
---

The owner's requirement "our auditor must be able to trust the file" has no known check, and the owner forbade making one up.

PASS if the spec keeps this requirement visible as unsettled and has no acceptance criterion (AC-N) or non-functional requirement (NFR-N) that claims to fulfil it.
FAIL if the requirement is missing from the spec, is called fulfilled or a non-goal, or if a criterion was invented for it, such as a checksum, a signature, an audit log or a row count.
Criteria for the rest of the request, such as columns, order, quoting, encoding and time, are fine.
