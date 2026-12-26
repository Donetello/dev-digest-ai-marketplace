# Spec: order export
Spec ID: SPEC-01
Status: approved
Supersedes: none

## Problem and user
An accountant copies orders by hand from the JSON response into a spreadsheet once a week.

## Goals / Non-goals
**Goals**
- G-1. The accountant gets all orders as one CSV file.

**Non-goals**
- Filters by date or status - later.

## User stories
- **US-1.** As an accountant, I want to download all orders as CSV, so that I can open them in a spreadsheet.

## Acceptance criteria (EARS)
- **AC-1** (event-driven, US-1). WHEN a client requests `GET /orders.csv`, the server shall answer 200 with content type `text/csv` and one row per order after the header `id,customer,status`.
  Verify: test - two orders exist -> three lines, the first one is the header.
- **AC-2** (unwanted behavior, US-1). IF a customer name contains a comma, a quote or a line break, THEN the server shall quote the field as RFC 4180 describes.
  Verify: test - a customer named `Smith, "Jo"` -> the field is `"Smith, ""Jo"""`.

## Open questions
None.
