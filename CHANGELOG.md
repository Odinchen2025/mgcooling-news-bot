# V2.0 — 2026-12-07

- Role-based dashboard, eight topic filters, ranking and near-duplicate candidates, public company watchlist and three source-linked CDU benchmark entries.
- Rule-based insights (title only), explicit source uncertainty, no new API costs. Original news filters, LINE copy, quotes and scheduled workflow retained.
- English RSS locale, engineering queries, complete RSS-failure guard. New feed categories populate after the next successful scheduled/manual run.
- Tests: `node tests/intelligence.test.cjs` (25 checks; simulated DOM, not a real-browser E2E test). Run `python -m py_compile daily_bot.py` before collector changes.
- Limitations: no verified project database/map, historical analytics, automated full-text primary-source verification or multilingual translation pipeline; benchmark values are manually sourced, not live. Existing optional AI digest remains conditional on its configured key.
- Rollback: revert the V2 merge commit on main (do not reset the live news data); baseline branch `backup-v1-20261207` retains the pre-change snapshot. Never place internal customer or factory data in this public repository.
