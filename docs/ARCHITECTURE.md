# Architecture Overview

HAL (HubSpot Agentic Layer) is organized to keep discovery and execution safe, testable, and auditable.

## Core Modules

- `src/index.ts`: CLI entry point
- `src/discovery/*`: Bounded discovery (read-only)
- `src/hubspot/*`: API wrappers with retries and rate limiting
- `src/models/*`: JSON schemas for output validation
- `src/utils/*`: Idempotency, retry, logging, scoring
- `artifacts/`: Generated discovery artifacts and run logs

## Key Flows

### Discovery Mode

1. List object schemas
2. Identify Station Code custom object type
3. Pull properties for tickets, contacts, companies, station codes
4. Discover ticket pipelines and stage IDs
5. Discover association labels (Station Code <-> Contact)
6. Sample recent records to validate traversal
7. Assemble artifacts + validate JSON schema

### HAL Runner (Planned)

1. Parse inbound event (email)
2. Classify intent + extract entities
3. Resolve HubSpot records
4. Build deterministic action plan
5. Execute only when `HAL_ALLOW_WRITES=true`
6. Verify and write run output

## Safety & Idempotency

- No hardcoded HubSpot IDs
- Writes are gated by `HAL_ALLOW_WRITES=false` by default
- Every write uses deterministic idempotency keys
- No destructive actions (no deletes, no mass updates)

## Validation

- Discovery output is validated via JSON schema
- Workflow rules are validated via JSON schema
- Tests cover idempotency and schema validation
