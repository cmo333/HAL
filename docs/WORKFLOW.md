# Workflow Playbook

This playbook makes daily progress visible, auditable, and recruiter-friendly.

## Daily Loop (Hybrid Automation)

1. Work in small, reviewable increments.
2. Keep commits focused and descriptive.
3. Run tests before pushing.
4. Push only if tests pass.

## Manual Quickstart

```bash
npm test
scripts/auto-commit-push.sh
```

## Commit Message Convention

Prefer Conventional Commits:

- `feat(discovery): add pipeline discovery`
- `fix(hubspot): guard retry on writes`
- `test: add schema validation`
- `docs: add workflow playbook`

If you just want a safe default for daily progress, use:

- `chore: daily progress YYYY-MM-DD`

## Pre-Push Checklist

- `npm test` passes
- No secrets added (check `.env` is ignored)
- Artifacts are only committed intentionally

## Branching

- Use `main` for now.
- If a change is risky or large, create a short-lived branch and merge back.

## Recruiter Notes

This repo is structured to show:

- Safety-first design (read-only discovery, gated writes)
- Idempotency patterns and dedupe logic
- JSON schema validation and test coverage
- Clear, incremental commits and decision records
