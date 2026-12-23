# Volt AI

[![License: MIT](https://img.shields.io/badge/Volt_AI-MIT-11775b)](LICENSE) [![Release](https://img.shields.io/github/v/release/Abuafnaan1/volt-ai)](https://github.com/Abuafnaan1/volt-ai/releases)

Chat with free cloud models in Auto, build custom assistants and browse **11 open-source forks** in one workspace. Compare code across projects, clone the full collection, or download just the tool you need.

[Open Volt](https://volt-ai.salmanrazzak6.chatgpt.site/) · [Explore the projects](#project-collection) · [Build locally](#local-build) · [Contribute](CONTRIBUTING.md)

## Volt AI in 77 seconds

<p align="center">
  <a href="https://youtu.be/04fQA3L6lyI"><img src="docs/media/volt-walkthrough.png" width="640" alt="Watch the Volt AI walkthrough on YouTube — 11 forks, one repository"></a>
</p>

<p align="center">
  <strong><a href="https://youtu.be/04fQA3L6lyI">Watch on YouTube</a></strong> &nbsp;·&nbsp; <a href="https://x.com/abuafnaan_1/status/2134137904238916017">Watch and discuss on X (Twitter)</a>
</p>

The walkthrough shows how to compare two source files and clone only Volt Memory. [Skip to the Git commands](https://youtu.be/04fQA3L6lyI?t=42) if you're ready to download.

## Compare code in Volt

1. Open **Library → GitHub projects** and choose a project.
2. Open a text file, highlight the lines you want and select **Add to prompt**.
3. Repeat with a second project. Review both excerpts before sending your question.

### Start chatting without API keys

1. Enter a prompt with **Auto** selected. Choose **Continue with Puter** and sign in when prompted. The ChatGPT account link is separate.
2. Review the 18+ notice before sending. With no owner keys configured, Auto checks the [Puter catalog](https://docs.puter.com/AI/listModels/) for text models marked `:free` with zero input and output prices. The list refreshes before each cloud message and every five minutes after connection.
3. On a model rate limit, Auto tries up to two other eligible models. It can continue locally if the browser already has a model available. Account limits and daily quotas still apply. Auto never switches to a paid Puter model.
4. Choose GPT, Claude or Gemini explicitly for other models. These can charge your Puter account. Confirm the model before sending. Use **Settings → Disconnect Puter** to sign out.

Puter runs its SDK in the page after you choose to connect. Messages and bot instructions go to Puter and the selected provider. Keep sensitive content out of cloud prompts. Bot presets can share an underlying model. Media generation and live search require separate integrations.

 Browser AI, speech recognition and translation depend on browser support.

## Project collection

The eleven folders below are Git submodules pinned to commits in Abuafnaan1’s forks. Each project retains its own history, license and setup instructions. Cloning with submodules downloads the source. Volt does not install or run these tools automatically.

| Project | Focus | Upstream |
| --- | --- | --- |
| [volt-code](projects/volt-code) | Coding assistant | [Alishahryar1/free-claude-code](https://github.com/Alishahryar1/free-claude-code) |
| [volt-cli](projects/volt-cli) | Command-line interfaces | [HKUDS/CLI-Anything](https://github.com/HKUDS/CLI-Anything) |
| [volt-memory](projects/volt-memory) | Coding session memory | [thedotmack/claude-mem](https://github.com/thedotmack/claude-mem) |
| [volt-router](projects/volt-router) | Model routing | [cheaper-inference/OmniRoute](https://github.com/cheaper-inference/OmniRoute) |
| [volt-superpowers](projects/volt-superpowers) | Development workflows | [obra/superpowers](https://github.com/obra/superpowers) |
| [volt-llm-api](projects/volt-llm-api) | Model API tools | [tashfeenahmed/freellmapi](https://github.com/tashfeenahmed/freellmapi) |
| [volt-design](projects/volt-design) | Interface design | [nextlevelbuilder/ui-ux-pro-max-skill](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) |
| [volt-orchestrator](projects/volt-orchestrator) | Agent orchestration | [paperclipai/paperclip](https://github.com/paperclipai/paperclip) |
| [volt-agent-core](projects/volt-agent-core) | Coding agent configuration | [affaan-m/ECC](https://github.com/affaan-m/ECC) |
| [volt-api-hub](projects/volt-api-hub) | API directory | [public-apis/public-apis](https://github.com/public-apis/public-apis) |
| [volt-trader](projects/volt-trader) | Trading research tools | [Jakeschincariol/day-trader-skill](https://github.com/Jakeschincariol/day-trader-skill) |

### Get all eleven projects

```sh
git clone --recurse-submodules --shallow-submodules https://github.com/Abuafnaan1/volt-ai.git
cd volt-ai
git submodule status
```

For an existing checkout, run `git submodule sync --recursive` followed by `git submodule update --init --depth 1`. GitHub’s source ZIP excludes submodule contents. To fetch only one project, use `git submodule update --init --depth 1 projects/volt-memory`.

## Local build

Volt itself needs Node.js 22 or newer and no third-party packages. The build and offline tests work without checking out the submodules.

```sh
npm test
```

The build bundles the HTML, browser script and artwork into `dist/server/index.js`. Tests exercise authentication, regional restrictions, provider selection and simulated replies. They do not make paid API calls.

## Hosting and providers

Deploy the Worker behind ChatGPT Sites authentication. Never trust identity headers submitted directly by a browser. Store keys only in the host’s secret manager.

| Route | Server secret | Behavior |
| --- | --- | --- |
| Gemini | `GEMINI_API_KEY` | Eligible Flash-Lite models in supported regions |
| OpenRouter | `OPENROUTER_API_KEY` | Zero-priced endpoints marked free |
| OpenAI | `OPENAI_API_KEY` | GPT through Responses, explicit selection |
| Anthropic | `ANTHROPIC_API_KEY` | Claude through Messages, explicit selection |

Optional overrides are `OPENAI_MODEL` and `ANTHROPIC_MODEL`. Auto excludes direct OpenAI and Anthropic routes. Set provider spending limits before enabling credentials. The built-in throttle is per Worker instance. Free-tier quotas and provider data policies apply.

## Privacy and permissions

Chat history stays in tab memory. Cloud requests include the current message and up to ten earlier messages. Free Google requests may be reviewed for training. Cloud chat requires adult confirmation. The GitHub panel reads public content through GitHub’s API and falls back to a saved list when rate limited. Private repository access, commits and pull requests require separate authorization. See [security guidance](SECURITY.md).

## License and attribution

Copyright © 2026 Salman Razzak. Original Volt AI code is available under the [MIT License](LICENSE). The 11 linked projects keep their own licenses. See [third-party credits, licenses and notices](THIRD_PARTY_LICENSES.md). Renamed forks remain independent of their upstream authors.
