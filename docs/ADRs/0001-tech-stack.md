# ADR 0001: TypeScript/Node for HAL

Date: 2026-02-04

## Status

Accepted

## Context

HAL requires a CLI, JSON schema validation, and safe HTTP integrations with HubSpot.

## Decision

Use TypeScript/Node with `tsx` for execution and `ajv` for JSON schema validation.

## Consequences

- Easy CLI execution and typing
- Built-in `fetch` support in Node 18+
- Schema validation is fast and well-supported
