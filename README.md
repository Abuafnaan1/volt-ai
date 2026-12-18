# Volt AI

A Sites Worker with hosted ChatGPT sign-in, Google Gemini, free OpenRouter routing and browser translation. Visitors never need to supply provider credentials.

## Build
Use Node 22 or newer. Run `node build.mjs` then `node test.mjs`. Tests mock the cloud provider. Deploy dist/server/index.js behind ChatGPT Sites. Never trust identity headers outside that authenticated gateway.

## Configuration
Use hosted secrets GEMINI_API_KEY and optionally OPENROUTER_API_KEY. Only use a Google free-tier project without billing. This repository contains no credentials or production deployment identifiers.

## Limits
An allowlist limits Google free access to selected regions. Users must affirm they are adults before cloud chat. Google may review free prompts and replies. Chats are kept in tab memory. The rate limit is per worker instance. Provider quotas apply. Browser speech and translation depend on language support. No paid models are enabled.


## Direct chat
Set native server secrets OPENAI_API_KEY, ANTHROPIC_API_KEY and GEMINI_API_KEY individually. Optional OPENAI_MODEL and ANTHROPIC_MODEL override the GPT and Claude defaults. Website subscriptions do not fund these APIs. Configure quotas and budget controls with the providers before enabling public traffic. Auto excludes the direct OpenAI and Anthropic routes. The ChatGPT card uses an OpenAI GPT model through Responses. It does not access ChatGPT user history or subscriptions. Visitors use hosted sign-in and never enter provider keys.

## GitHub public repositories
Opening GitHub refreshes the public account list through the GitHub REST API. If the API is rate limited, Volt shows its last known list. File previews read up to 40,000 characters from raw.githubusercontent.com. Add selected excerpts to a draft before sending. GitHub handles edit review and pull requests under the visitor's own permissions. Volt has no repository write token or private GitHub access.
