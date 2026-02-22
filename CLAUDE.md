# CLAUDE.md

## Commands

```bash
bun install          # Install dependencies
bun run dev          # Start Electron in dev mode
bun run build        # Build for production
bun run build:mac    # Build macOS distributable
bun run lint         # Run ESLint
bun run format       # Run Prettier
bun run typecheck    # Run TypeScript + svelte-check
```

## Project Structure

```
src/
├── main/                        # Electron main process
│   ├── index.ts                 # App entry, window creation, IPC registration
│   ├── ipc/                     # IPC handlers (analysis, project, settings, testing)
│   ├── mcp/server.ts            # MCP HTTP server on port 3100
│   ├── schemas/                 # Zod schemas (analysis, testPlan, testResult)
│   ├── services/
│   │   ├── ai.ts                # OpenRouter AI integration (3-phase pipeline)
│   │   ├── browserManager.ts    # Playwright browser lifecycle
│   │   ├── sourceReader.ts      # Source code reading
│   │   └── testExecutor.ts      # Test case execution orchestration
│   └── tools/                   # AI tool definitions (browser, filesystem)
├── preload/                     # Electron preload scripts + type definitions
└── renderer/src/                # Svelte 5 frontend
    ├── App.svelte               # Root component (5 views)
    ├── components/              # Reusable UI components
    ├── views/                   # Dashboard, Analysis, TestPlan, TestRunner, Settings
    ├── stores/                  # Svelte 5 rune-based state ($state, $derived)
    └── lib/                     # Utilities and report builder
```

## Architecture

- **Main process**: Electron + Node.js services. IPC handlers bridge renderer requests to services.
- **Renderer**: Svelte 5 with runes (`$state`, `$derived`, `$state.snapshot()`). No SvelteKit.
- **AI pipeline**: Three phases — (1) explore project with filesystem tools, (2) structure JSON output, (3) execute tests with browser tools.
- **Browser automation**: Playwright launches Chromium. One page per test case for parallel execution.
- **MCP server**: HTTP transport at `http://127.0.0.1:3100/mcp` (configurable via `MCP_PORT` env var). Exposes `run_tests` tool.

## Key Patterns

- Stores use Svelte 5 runes, not legacy stores. State is declared with `$state()` and derived values with `$derived()`.
- Schemas are validated with Zod. All AI outputs pass through schema validation.
- AI service uses Vercel AI SDK with OpenRouter provider.
- Test steps are an enum: navigate, click, fill, assert, wait, screenshot, select, pressKey.
