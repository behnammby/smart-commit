# Smart Commit

AI-powered commit message generation for VS Code using OpenAI-compatible providers.

## Features

- Generates conventional commit messages from your staged changes
- Button in the Source Control view title bar (sparkle icon)
- Respects commit guidelines from `CONTRIBUTING.md`, `AGENTS.md`, etc.
- Works with any OpenAI-compatible API (OpenAI, Anthropic, Ollama, etc.)

## Usage

1. Stage your changes (`git add`)
2. Click the sparkle icon in the Source Control view title bar, or run **Smart Commit: Generate Commit Message** from the command palette
3. The generated commit message is automatically filled into the SCM input box

## Configuration

| Setting | Default | Description |
|---|---|---|
| `smart-commit.apiKey` | `""` | API key for the provider |
| `smart-commit.baseUrl` | `https://api.openai.com/v1` | Base URL of the API |
| `smart-commit.model` | `gpt-4o-mini` | Model to use for generation |

If no API key is configured, you'll be prompted to enter one on first use.

## Context Files

The extension reads these files from the repo root to guide commit message style:

- `CONTRIBUTING.md` / `contributing.md`
- `AGENTS.md` / `agents.md`
- `.commit_template`
- `COMMIT_TEMPLATE.md` / `commit_template.md`

## Build

```sh
npm install
npm run compile
npx @vscode/vsce package
```

## Install

```sh
code --install-extension smart-commit-0.0.1.vsix
```
