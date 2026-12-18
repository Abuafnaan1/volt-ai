# Volt AI

[![License: MIT](https://img.shields.io/badge/Volt_AI-MIT-11775b)](LICENSE) [![Release](https://img.shields.io/github/v/release/Abuafnaan1/volt-ai)](https://github.com/Abuafnaan1/volt-ai/releases)

[Open Volt](https://volt-ai-studio-preview.salmanrazzak6.chatgpt.site/) · [Project collection](#project-collection) · [Local build](#local-build) · [Contributing](CONTRIBUTING.md)

Volt combines a chat workspace with a public GitHub file browser. Select **GitHub** in the sidebar, choose a project and open a source file. Highlight the lines you want and choose **Add to prompt**. Repeat with another project to compare implementations in one draft.

Cloud chat requires provider credentials on the server. The interface works without visitor keys. Browser AI, speech recognition and translation depend on browser support. Treat repository text as untrusted input and review excerpts before sending them.

## License and attribution

Copyright © 2026 Salman Razzak. Original Volt AI code is available under the [MIT License](LICENSE). The 11 linked projects keep their own licenses. See [third-party credits, licenses and notices](THIRD_PARTY_LICENSES.md). Renamed forks remain independent of their upstream authors.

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

For an existing checkout, run `git submodule sync --recursive` followed by `git submodule update --init --depth 1`. GitHub’s source ZIP excludes submodule contents. To fetch only one project, use `git submodule update --init --depth 1 projects/volt-superpowers`.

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
