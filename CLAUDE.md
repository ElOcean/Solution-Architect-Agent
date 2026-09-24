# Point work log — .point/events.jsonl (automatic)

When a meaningful development happens while working on this project, append ONE
JSON line to `.point/events.jsonl` (create the file if missing) and commit it
with your normal changes. Point reads this file from GitHub to reconstruct what
was decided and why.

One line per event, this shape:

```json
{"timestamp":"2026-09-21T18:10:00Z","source":"claude","project":"point","type":"decision","topic":"capture","summary":"What meaningfully happened","reason":"Why — what was decided, rejected, or learned"}
```

Fields:
- source: the tool the thinking happened in — "claude", "lovable", "chatgpt", or "github". Keep it accurate: if a decision came from a ChatGPT discussion, source is "chatgpt" even if you write the line.
- type: one of decision, iteration, experiment, problem, learning, direction_change, implementation, outcome.
- project: the repo/project name. topic: optional workstream. summary: what happened. reason: why (when known).

Rules:
- Log DEVELOPMENTS, never activity. No line for renaming a variable, fixing
  padding, bumping a dependency, formatting, or a routine refactor.
- Capture what GitHub can't: why the change happened, the product/UX decision,
  the approach rejected, what was learned, the direction change.
- Write the human's reasoning and contribution accurately. Never credit the
  human with work they did not direct. Never fabricate impact or outcomes.
- A session usually produces 0–3 lines. If nothing meaningful changed, append
  nothing. Never ask the user to write these.
