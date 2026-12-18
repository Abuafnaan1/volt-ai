# Volt AI

A Sites Worker with hosted ChatGPT sign-in, Google Gemini, free OpenRouter routing and browser translation. Visitors never need to supply provider credentials.

## Build
Use Node 22 or newer. Run `node build.mjs` then `node test.mjs`. Tests mock the cloud provider. Deploy dist/server/index.js behind ChatGPT Sites. Never trust identity headers outside that authenticated gateway.

## Configuration
Use hosted secrets GEMINI_API_KEY and optionally OPENROUTER_API_KEY. Only use a Google free-tier project without billing. This repository contains no credentials or production deployment identifiers.

## Limits
An allowlist limits Google free access to selected regions. Users must affirm they are adults before cloud chat. Google may review free prompts and replies. Chats are kept in tab memory. The rate limit is per worker instance. Provider quotas apply. Browser speech and translation depend on language support. No paid models are enabled.

