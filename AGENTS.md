# Instructions for Codex

Follow `CLAUDE.md` for all project rules.

## Code Review Rules

- Write the review in English.
- Report a finding only if it is one of these: a bug, a data loss in `localStorage` (including a broken migration of old saved data), a security or privacy problem, a crash or a blocked screen, a wrong result, or a violation of a rule in `CLAUDE.md` (for example: a network request, a missing translation in one of the 5 languages, `alert`/`confirm`/`prompt`, a change to `.github/` that the issue did not ask for).
- Each finding needs a concrete input or scenario from this project that fails. Do not report a case that has no realistic input.
- Threat model: a personal tool with one user and no server. The page runs in the browser, and all data stays in `localStorage`. Report broken import of a JSON file, silent data loss and failures that stop a screen. Do not report an attack that needs a hostile server.
- Do not report style, naming, formatting, missing comments or docs, or optional refactoring.
- Use P1 for data loss, security problems and crashes. Use P2 only for wrong results that a real user can trigger. Do not use P2 for extra hardening.
- On a re-review, check the new commits and the earlier findings. Do not raise new minor findings about code that did not change. Do not repeat a finding that is fixed or answered.
- If there are no valid findings, write "Didn't find any major issues."
