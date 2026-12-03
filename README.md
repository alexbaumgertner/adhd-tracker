# Focus Week — ADHD habit tracker

A one-page tracker for a 7-day experiment with evidence-based behavioral techniques for adult ADHD (inattentive type). The techniques come from cognitive-behavioral therapy (CBT) and meta-cognitive therapy (Solanto).

**Live page:** https://alexbaumgertner.github.io/adhd-tracker/

## What it does

- Lets you select 3–5 techniques for the week and mark each day: done, minimal version, or skipped.
- Gives you tools: a focus timer ("distraction delay"), a parking lot for distractions, an estimate-versus-actual log, a thought record, and a sleep log.
- Shows a weekly review with a summary per technique, and keeps an archive of past weeks.
- Has a "Today" section with large buttons for one-hand use on a phone.
- Speaks 5 languages: English, Russian, Ukrainian, Turkish and German. The page picks the language of your browser. Change it with the language list. To force a language, add `?lang=de` to the address.
- Works on a phone from 320 px width. The layout adapts to the screen, and the dark theme follows your system.

## Data and privacy

- All data stays in your browser (`localStorage`). The page does not send data anywhere.
- Use **Export JSON** to make a backup and **Import JSON** to restore it.

## Run locally

Open `index.html` in a browser. There is no build step and there are no dependencies.

Run the checks with `npm test` (Node.js 22 or newer). The checks cover the translations, the script syntax, the privacy rules and the size limit.

## Development

Each task is a GitHub issue. The owner adds the label `claude`, and a Claude agent makes a pull request. The agent works only on issues and comments from the owner. See [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md) for the flow, the one-time setup and the security model. The agent rules are in [CLAUDE.md](CLAUDE.md).

## Translations

All texts are in the JSON block `i18n-data` in `index.html`. The first draft is a machine translation. To fix a text, open an issue with the language, the key and the better text.

## Deploy

Each push to `main` deploys the page to GitHub Pages with `.github/workflows/pages.yml`.
In **Settings → Pages**, set **Source** to **GitHub Actions**.

## Disclaimer

This is a self-help tracker. It is not medical advice and it does not replace treatment. Talk to your doctor before you change any medication.
