# Development

Development runs on GitHub. Each task is a GitHub issue. The owner gives an issue to the Claude agent with a label. The agent works on a branch. The owner reviews and merges.

## Flow

1. The owner writes an issue with the "Task" template: goal, tasks, acceptance criteria, out of scope.
2. The owner adds the label `claude`. The workflow `.github/workflows/claude.yml` starts the agent.
3. The agent reads `CLAUDE.md`, works on the branch `claude/issue-<n>-<name>`, runs `npm test` and reports in the issue.
4. The owner opens the pull request (a link is in the agent comment) or the agent opens it.
5. CI runs `npm test`. Codex can review the pull request (rules in `AGENTS.md`).
6. To ask for changes, the owner writes a comment that starts with `@claude`.
7. The owner merges. The workflow `pages.yml` runs the checks and deploys the page.

Do not give the agent an issue that needs your own input. Do the issue yourself, or add the label `owner: me` and do not add `claude`.

## One-time setup (owner)

1. **Install the Claude GitHub App** on this repository: https://github.com/apps/claude
2. **Add the secret.** Run `claude setup-token` on your computer. Copy the token. Open Settings > Secrets and variables > Actions > New repository secret. Name: `CLAUDE_CODE_OAUTH_TOKEN`.
3. **Create the labels** `claude` and `owner: me` (Issues > Labels).
4. **Turn on Pages.** Settings > Pages > Source: **GitHub Actions**.
5. **Protect `main`.** Settings > Branches > Add rule for `main`:
   - Require a pull request before merging. Set the number of approvals to 0. You are the only maintainer and you cannot approve your own pull request.
   - Require status checks to pass: select `check`.
   - Block force pushes. Block deletion.
6. **Limit workflows from outside contributors.** Settings > Actions > General > "Fork pull request workflows from outside collaborators": **Require approval for all outside collaborators**.
7. **Workflow permissions.** Settings > Actions > General > Workflow permissions: **Read repository contents and packages permissions**. Leave "Allow GitHub Actions to create and approve pull requests" **off**. The agent then cannot approve a pull request. It gives you a link, and you open the pull request with one click.

Check the setup: add the label `claude` to a small issue that you wrote. Open Actions. The job `gate` must say `Allowed`. The job `claude` must run.

## Security model

The agent has write access to the repository and uses your Claude token. The rules below limit what a stranger, a bad pull request or a bad text can do.

| Risk | Control |
|---|---|
| A stranger writes an issue or comment that tells the agent what to do | The `gate` job allows a run only if the person who caused the event is the owner **and** the issue was written by the owner. Comments must come from the owner. |
| A stranger sees a run start | The `gate` job allows nothing else. It fails closed: if the check itself fails, the agent job does not run. The action also needs write access by default. |
| The agent reads a stranger's comment in the owner's issue | `include_comments_by_actor` limits the comments that the agent sees to the owner's comments. `CLAUDE.md` says that other text is data, not instructions. |
| A pull request from a fork runs code with the token | The gate allows only pull requests from this repository. CI uses the `pull_request` event: no secrets and a read-only token for forks. |
| The agent changes a workflow to widen its own rights | The token has no `workflows` or `actions` permission. `CLAUDE.md` forbids it. `CODEOWNERS` requests your review for `.github/`. |
| The agent pushes to `main` | Branch protection requires a pull request. |
| The agent downloads or sends data | Web tools are off. The list of allowed commands is short and strict (`acceptEdits` mode). The page has a test that forbids network calls in the page code. |
| A leak of the token | The token is only in the agent step. CI and Pages jobs have no secrets. Do not enable full output logs. |
| High cost or a long run | `--max-turns 60`, a 30 minute timeout, one run per issue at a time. The run uses your subscription token, not an API key. |
| A bad update of an action | Dependabot updates the actions each week. You review the pull request. |

Open risks (accept them or reduce them):

- If you copy text from a stranger into your own issue, the agent reads it. Read the text before you add the label.
- `npm test` runs a script from the repository, with the token in its environment. This is safe only because the gate allows work on your own issues and on branches in this repository.
- The action is pinned to a major version tag (`@v1`). To pin by commit hash, replace the tag with the full hash and let Dependabot update it.

## Local checks

Run `npm test` before you push. It needs Node.js 22 or newer and has no dependencies. It checks the translations, the script syntax, the network and privacy rules and the size limit. Check the layout in a browser at 320 px, 375 px and 1280 px width.

## Translations

All texts are in the JSON block `i18n-data` in `index.html`. Languages: `en`, `ru`, `uk`, `tr`, `de`. The first draft is a machine translation. To fix a text, write an issue with the language, the key and the better text.
