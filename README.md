# Focus Week — ADHD habit tracker

A one-page tracker for a 7-day experiment with evidence-based behavioral techniques for adult ADHD (inattentive type). The techniques come from cognitive-behavioral therapy (CBT) and meta-cognitive therapy (Solanto).

**Live page:** https://alexbaumgertner.github.io/adhd-tracker/

## What it does

- Lets you select 3–5 techniques for the week and mark each day: done, minimal version, or skipped.
- Gives you tools: a focus timer ("distraction delay"), a parking lot for distractions, an estimate-versus-actual log, a thought record, and a sleep log.
- Shows a weekly review with a summary per technique, and keeps an archive of past weeks.

## Data and privacy

- All data stays in your browser (`localStorage`). The page does not send data anywhere.
- Use **Export JSON** to make a backup and **Import JSON** to restore it.

## Run locally

Open `index.html` in a browser. There is no build step and there are no dependencies.

## Deploy

Each push to `main` deploys the page to GitHub Pages with `.github/workflows/pages.yml`.
In **Settings → Pages**, set **Source** to **GitHub Actions**.

## Disclaimer

This is a self-help tracker. It is not medical advice and it does not replace treatment. Talk to your doctor before you change any medication.
