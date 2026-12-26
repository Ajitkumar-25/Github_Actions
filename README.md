# GitHub Actions Playground

![CI](https://github.com/Ajitkumar-25/Github_Actions/actions/workflows/pipeline.yml/badge.svg)
[![Quality Gate Status](https://sonarcloud.io/api/project_badges/measure?project=Ajitkumar-25_Github_Actions&metric=alert_status)](https://sonarcloud.io/summary/new_code?id=Ajitkumar-25_Github_Actions)

A small Express.js API that I built to learn **CI/CD with GitHub Actions and Docker**.
The app is intentionally simple so the focus stays on the pipeline.

**Live app:** https://github-actions-playground-latest.onrender.com/

## The App

| Route | Method | Description |
|-------|--------|-------------|
| `/` | GET | Returns deployment info as JSON |
| `/health` | GET | Returns `{ "status": "ok" }` |
| `/add` | POST | Adds two numbers: `{ "a": 2, "b": 3 }` returns `{ "result": 5 }` |

`app.js` holds the routes and `server.js` starts the server. They are separate on purpose, so tests can import `app` without starting a real server.

## The Pipeline

```
pull request:  test → docker
merge to main: test → docker → publish → deploy
```

| Job | What it does |
|-----|--------------|
| `test` | Installs deps with `npm ci`, runs ESLint, runs Jest with coverage, scans with SonarQube Cloud, smoke-tests the real server |
| `docker` | Builds the image, runs the container, and curls it |
| `publish` | Pushes the image to GitHub Container Registry (only on `main`) |
| `deploy` | Calls Render's deploy hook so the new image goes live |

---

## What I Learned: CI (Continuous Integration)

### 1. Core concepts
- **CI** means automatically building and testing code on every change, so problems are caught early.
- A **workflow** is a YAML file in `.github/workflows/`.
- A **runner** is a temporary virtual machine that GitHub starts for each run and destroys afterwards. My laptop only edits text. Node and Docker are installed on the runner, not on my machine.
- A workflow has **triggers** (`on`), **jobs**, and **steps**.
- **`uses`** runs a prebuilt action (e.g. `actions/checkout@v7`), while **`run`** executes a shell command.
- `needs:` makes one job wait for another, and `if:` makes a job run only under a condition.
- YAML is indentation-sensitive. Use spaces, never tabs.

### 2. Code quality and security
- **ESLint** catches likely bugs and style problems before tests run.
- **Dependabot** opens PRs for outdated or vulnerable dependencies and actions. A green CI run on its PR is the safety net for merging it.
- **CodeQL** scans the code for security vulnerabilities (Security tab).
- **Least privilege:** the workflow defaults to `contents: read`, and only the `publish` job gets `packages: write`.

### 3. Branch protection and the PR workflow
- `main` is protected, so direct pushes are blocked.
- Required rules:
  - Changes must come through a **pull request**.
  - The **`test` status check must pass** before merging.
- The workflow I follow:

```
create branch → commit → push → open PR → CI runs → green ✓ → merge
```

### 4. Reading failed runs
- **404 on `GET /`:** `Expected: 200 / Received: 404` meant the route wasn't registered.
- **Docker build failure:** the `>>>` marker in the log points to the failing Dockerfile line. `npm ci` failed because only `package.json` was copied, not `package-lock.json`. The fix was `COPY package*.json ./`.
- **Code and tests out of sync:** if I change what a route returns, I must update its test too, or CI goes red and nothing deploys.

### 5. Reproducible installs
- `package-lock.json` pins exact dependency versions, and it should be committed.
- `npm ci` installs exactly what the lockfile says, so CI and Docker use the same versions.
- `cache: npm` in `setup-node` speeds up repeat runs.

### 6. Static analysis with SonarQube Cloud
- Sonar analyzes code for **bugs, vulnerabilities, security hotspots, code smells and duplication**, and tracks **test coverage** over time. ESLint checks style, CodeQL checks security, and Sonar adds quality trends and a gate.
- I use **CI-based analysis**, not Automatic Analysis. Automatic Analysis can't read my Jest coverage report, and having both on at once causes a conflict error.
- `sonar-project.properties` tells Sonar what to analyze and where the coverage file is (`coverage/lcov.info`). Files my tests never load, like `server.js`, are excluded from coverage so they don't count as 0%.
- The scan step runs **after the tests**, so the coverage report exists when Sonar looks for it.
- `fetch-depth: 0` downloads the full git history, so Sonar can tell new code from old code.
- A **quality gate** judges new code, and `sonar.qualitygate.wait=true` makes the pipeline fail if the gate fails.
- The action is **pinned to a commit SHA**, so it can't change underneath me. Dependabot can still update it.
- `SONAR_TOKEN` is stored as a GitHub secret in **both** the Actions and Dependabot stores, because Dependabot PRs can't read normal Actions secrets.
- **Security lesson:** a token visible in a screenshot or chat must be treated as leaked. Revoke it and create a new one.
- Free tier: public repos are free with no size limit, and private repos are free up to 50k lines of code. Check Sonar's pricing page for current limits.

---

## What I Learned: Docker

```
Dockerfile ──docker build──► Image ──docker run──► Container
(recipe)                     (packed box)          (running app)
```

- **Docker packages the app and everything it needs into one image** that runs the same way on any machine.
- Key Dockerfile instructions: `FROM`, `WORKDIR`, `COPY`, `RUN`, `ENV`, `EXPOSE`, `CMD`.
- **Layer caching:** copy `package*.json` and install dependencies *before* copying the code, so Docker reuses the install layer when only code changes.
- `--omit=dev` keeps Jest and ESLint out of the production image.
- **`.dockerignore`** keeps `node_modules`, `.git` and test files out of the build.
- **Port mapping** (`-p 5000:5000`) is what makes a container reachable from outside. Without it the app runs but nothing can connect.
- Useful commands: `docker build`, `docker images`, `docker run`, `docker ps`, `docker logs`, `docker stop`, `docker rm`.
- I practised these by hand in **GitHub Codespaces** (free for personal accounts, with limited monthly hours), then automated the same steps in CI.

---

## What I Learned: CD (Continuous Delivery / Deployment)

### 1. Container registry
- A **registry** is storage for images, like GitHub is storage for code. I use **GitHub Container Registry (ghcr.io)**.
- Each image gets two tags:
  - `latest`, the moving "newest" label.
  - The **commit SHA**, a permanent label that makes rollbacks possible.
- Registry image names must be **lowercase**.
- The package must be **public** for Render to pull it without credentials.
- Login in the workflow uses the automatic `GITHUB_TOKEN`, so there is no password to manage.

### 2. Deploying to Render
- Render runs the image from ghcr.io as an **image-backed web service**.
- Image-backed services do **not** redeploy automatically when a new image is pushed, so the workflow calls Render's **deploy hook** (a secret URL) after `publish`.
- The hook URL is stored as a **GitHub secret** (`RENDER_DEPLOY_HOOK`), never in the repo, and passed to the step through `env:`.
- `deploy` depends on `publish`, which only runs on `main`, so pull requests never go live.
- Free Render services can go to sleep when idle, so the first request after a pause can be slow.

### 3. The full loop
```
merge PR → tests pass → image built and checked → image pushed → Render notified → new version live
```
If any step fails, everything after it is skipped, so a broken version never goes live.

---

## Roadmap

- [x] Basic CI workflow (install, test, smoke test)
- [x] Fix a failing test using CI logs
- [x] Dependabot and CodeQL
- [x] Branch protection and PR workflow
- [x] ESLint in CI
- [x] Test coverage
- [x] CI status badge
- [x] Lockfile, `npm ci` and dependency caching
- [x] Dockerfile and image build in CI
- [x] Push image to GitHub Container Registry
- [x] Deploy automatically to Render
- [x] Verify an end-to-end change (edit code → merge → see it live)
- [x] SonarQube Cloud analysis with coverage and quality gate

## Notes
Check the **Actions** tab for run history and logs.
