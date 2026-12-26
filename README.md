# GitHub Actions Playground

![CI](https://github.com/Ajitkumar-25/Github_Actions/actions/workflows/ci.yml/badge.svg)

A small Express.js API that I built to learn **CI/CD with GitHub Actions**.
The app is intentionally simple so the focus stays on the pipeline.


## The App

| Route | Method | Description |
|-------|--------|-------------|
| `/` | GET | Returns a greeting |
| `/health` | GET | Returns `{ "status": "ok" }` |
| `/add` | POST | Adds two numbers: `{ "a": 2, "b": 3 }` returns `{ "result": 5 }` |

`app.js` holds the routes and `server.js` starts the server. They are separate on purpose, so tests can import `app` without starting a real server.


## What I Learned: CI (Continuous Integration)

### 1. Core concepts
- **CI** means automatically building and testing code on every change, so problems are caught early.
- A **workflow** is a YAML file in `.github/workflows/`.
- A **runner** is a temporary virtual machine that GitHub starts for each run and destroys afterwards. My laptop only edits text, and Node is installed on the runner, not on my machine.
- A workflow has **triggers** (`on`), **jobs**, and **steps**.
- **`uses`** runs a prebuilt action (e.g. `actions/checkout@v4`), while **`run`** executes a shell command.
- YAML is indentation-sensitive. Use spaces, never tabs.


### 2. Code quality and security
- **ESLint** catches likely bugs and style problems before tests run.
- **Dependabot** opens PRs for outdated or vulnerable dependencies and actions.
- **CodeQL** scans the code for security vulnerabilities (Security tab).

### 3. Branch protection and the PR workflow
- `main` is protected, so direct pushes are blocked.
- Required rules:
  - Changes must come through a **pull request**.
  - The **`test` status check must pass** before merging.
- The workflow I follow:

```
create branch → commit → push → open PR → CI runs → green ✓ → merge
```


## Roadmap

- [x] Basic CI workflow (install, test, smoke test)
- [x] Fix a failing test using CI logs
- [x] Dependabot and CodeQL
- [x] Branch protection and PR workflow
- [x] ESLint in CI
- [x] Test coverage
- [x] CI status badge
- [ ] Lockfile, `npm ci` and dependency caching
- [ ] Dockerfile and image build
- [ ] Push image to GitHub Container Registry
- [ ] Deploy automatically to Render (CD)