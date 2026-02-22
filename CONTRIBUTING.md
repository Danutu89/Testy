# Contributing to BrowserAuto

Thanks for your interest in contributing! Here's how to get started.

## Development Setup

1. **Fork and clone** the repository
2. Install dependencies:
   ```bash
   bun install
   ```
3. Start the dev server:
   ```bash
   bun run dev
   ```

## Making Changes

1. Create a branch from `main`:
   ```bash
   git checkout -b feat/my-feature
   ```
2. Make your changes
3. Run linting and type checks:
   ```bash
   bun run lint
   bun run typecheck
   ```
4. Format your code:
   ```bash
   bun run format
   ```
5. Commit and push your branch

## Pull Requests

- Open a PR against `main`
- Fill out the PR template
- Keep PRs focused — one feature or fix per PR
- Make sure linting and type checks pass

## Code Style

- **Prettier** handles formatting (config in `.prettierrc.yaml`)
- **ESLint** handles linting (config in `eslint.config.mjs`)
- Run `bun run format` before committing

## Commit Conventions

Use short, descriptive commit messages:

- `feat: add screenshot comparison` — new feature
- `fix: handle missing API key gracefully` — bug fix
- `docs: update MCP integration section` — documentation
- `refactor: extract browser pool logic` — refactoring
- `chore: bump playwright to 1.59` — maintenance

## Reporting Issues

Use the GitHub issue templates to report bugs or request features.

## Code of Conduct

This project follows the [Contributor Covenant](CODE_OF_CONDUCT.md). Please read it before participating.
