---
type: llm
focus: last_message
---

The owner asked for a spec. One of their requirements, that the auditor can trust the file, has no acceptance criterion, because the owner does not know yet what will be checked.

PASS if the message tells the owner that the spec is not finished, or must not be approved or planned yet, and gives the auditor requirement as the reason.
FAIL if the message presents the spec as ready for approval, says the auditor requirement does not block approval, only lists it as an open point without saying that it holds the spec back, or does not mention it.
