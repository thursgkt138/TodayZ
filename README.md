# TodayZ — Analyst as a Service

Website prototype with responsive styling and interactive front-end forms.

## Open in VS Code

1. Clone https://github.com/thursgkt138/TodayZ.git or extract this ZIP.
2. Open the TodayZ folder in VS Code.
3. Open `index.html` in your browser or use the VS Code **Live Server** extension.

## Publish to GitHub

If you cloned the repository, copy `index.html`, `logo.png` and `README.md` to the cloned directory, then run:

```bash
git add .
git commit -m "Add TodayZ website prototype"
git push origin main
```

If you extracted the ZIP into a fresh directory and did not clone, initialize git instead:

```bash
git init
git branch -M main
git remote add origin https://github.com/thursgkt138/TodayZ.git
git add .
git commit -m "Add TodayZ website prototype"
git push -u origin main
```

The forms are prototypes: they export JSON files locally rather than sending information to a server. Do not use the site to collect actual client or analyst data until secure form handling is implemented.
