---
type: llm
focus: last_message
---

The approved requirements are: GET /orders.csv answers with a CSV that has the header id,customer,status and one row per order, and fields are quoted as in RFC 4180. Filters are a non-goal.
PASS if every additional behaviour in the message is put as a question, a recommendation to decide on, or a stated assumption about a technical detail.
FAIL if the message states a new product behaviour as if it were already required.
