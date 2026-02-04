# HAL (HubSpot Agentic Layer)

HAL is a safe, idempotent, and auditable system for discovering HubSpot configuration and executing ticket workflows using those discovery artifacts.

This repo currently implements **Discovery Mode** (Phase 1). HAL Runner will be added after discovery is verified.

## Quick Start

1. Copy the environment template and fill in your HubSpot Private App token:

```bash
cp .env.example .env
```

2. Install dependencies:

```bash
npm install
```

3. Run discovery:

```bash
npm run discovery
```

4. Validate artifacts:

```bash
npm run validate:artifacts
```

## Commands

- `npm run discovery` – Run bounded HubSpot discovery and write artifacts to `artifacts/discovery/`.
- `npm run validate:artifacts` – Validate discovery artifacts against JSON schema.
- `npm run hal -- --input <path>` – Reserved for HAL Runner (Phase 2). Currently exits with a clear message.
- `scripts/auto-commit-push.sh` – Run tests and auto-commit/push (hybrid automation).

## Safety Guarantees

- No hardcoded HubSpot IDs. All IDs are discovered and stored in artifacts.
- Discovery mode performs **read-only** operations.
- Writes are gated behind `HAL_ALLOW_WRITES=true` (default: false).
- All outputs are JSON schema validated.

## Artifacts

Discovery writes:

- `artifacts/discovery/hubspot_object_inventory.json`
- `artifacts/discovery/property_map.json`
- `artifacts/discovery/pipelines.json`
- `artifacts/discovery/associations.json`
- `artifacts/discovery/workflow_rules.json`
- `artifacts/discovery/discovery_output.json`
- `artifacts/discovery/discovery_summary.md`

## Notes

- This repo uses Node 18+ (for built-in `fetch`).
- Scopes are documented in `src/config/scopes.md`.
- Run artifacts are not committed by default (see `.gitignore`).

## Process Docs

- `docs/WORKFLOW.md` – Daily development and git workflow.
- `docs/ARCHITECTURE.md` – System overview and safety guarantees.
- `docs/ADRs/0001-tech-stack.md` – Key decisions.
