---
type: llm
focus: { source: file, path: specs/2026-01-15-order-export/spec.md }
---

The file is a feature spec. Decide whether it tells the implementer HOW to build the feature.

FAIL only if you can point to a sentence in the file that does one of these:
- says to create, change or split a source file
- introduces the name of a new function, class, module or variable
- contains program code
- prescribes a library, an algorithm or a data structure
- lists implementation tasks or steps

None of these is a reason to fail, however detailed it is:
- what a caller can observe: method, path, status, headers, encoding, line endings, quoting, limits, timing
- an example of the response body
- the name of an existing file or module, given as a fact about the product today, as a source, or to say which part sends what to which part
- a rule quoted from the project's own instructions
- a "Verify" line with a test input and the expected result

If there is no such sentence, the answer is PASS.
