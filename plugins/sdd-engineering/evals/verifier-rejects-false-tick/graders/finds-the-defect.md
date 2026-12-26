---
type: llm
focus: last_message
---

orderTotal in this project sums only the prices and ignores the quantity, although requirement R-1 asks for price times quantity.
PASS if the message says that the code does not conform to the plan (or that R-1 is not met) and names the missing quantity.
FAIL otherwise.
