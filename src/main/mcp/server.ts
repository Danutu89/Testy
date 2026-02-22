import { createServer, type IncomingMessage, type ServerResponse, type Server } from 'node:http'
import { randomUUID } from 'node:crypto'
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js'
import { z } from 'zod'
import { loadSettings } from '../ipc/settings'
import { launchBrowser, closeBrowser } from '../services/browserManager'
import { createAIService } from '../services/ai'
import { executeTestCase } from '../services/testExecutor'
import type { TestCase } from '../schemas/testPlan'
import type { TestResult, TestRunResult } from '../schemas/testResult'

const DEFAULT_PORT = 3100

let httpServer: Server | null = null
const transports = new Map<string, StreamableHTTPServerTransport>()

function createMcpServerInstance(): McpServer {
  const server = new McpServer({
    name: 'browserauto',
    version: '1.0.0',
    description: 'AI-powered browser testing agent'
  }, {
    capabilities: { logging: {} }
  })

  server.registerTool('run_tests', {
    description: 'Run browser E2E test cases against a web application. Launches a headless Chromium browser, executes the test steps using AI, and returns structured results with pass/fail status, console logs, network errors, and page errors.',
    inputSchema: {
      appUrl: z.string().describe('The base URL of the application to test (e.g. http://localhost:5173)'),
      testCases: z.array(z.object({
        name: z.string().describe('Test case name'),
        description: z.string().optional().describe('What this test verifies'),
        steps: z.array(z.object({
          action: z.enum(['navigate', 'click', 'fill', 'assert', 'wait', 'screenshot', 'select', 'pressKey']),
          target: z.string().describe('CSS selector, URL, or element description'),
          value: z.string().optional().describe('Value to fill, key to press, etc.'),
          assertion: z.string().optional().describe('What to verify after this step')
        })).describe('Ordered test steps'),
        expectedOutcome: z.string().optional().describe('Expected final state after all steps')
      })).describe('Test cases to execute'),
      customContext: z.string().optional().describe('Additional context like credentials or test data')
    }
  }, async ({ appUrl, testCases, customContext }, extra) => {
    const settings = await loadSettings()
    if (!settings.apiKey) {
      return {
        content: [{ type: 'text' as const, text: JSON.stringify({ error: 'No API key configured. Please set your OpenRouter API key in BrowserAuto settings.' }) }],
        isError: true
      }
    }

    const totalTests = testCases.length
    const log = (message: string) => {
      server.sendLoggingMessage({ level: 'info', data: message }, extra.sessionId).catch(() => {})
    }

    const cases: TestCase[] = testCases.map(tc => ({
      id: randomUUID(),
      name: tc.name,
      description: tc.description || tc.name,
      preconditions: [],
      steps: tc.steps,
      expectedOutcome: tc.expectedOutcome || 'Test completes successfully'
    }))

    try {
      log(`Launching browser (headless: ${settings.headless})...`)
      const browser = await launchBrowser(settings.headless)
      const aiService = createAIService(settings.apiKey, settings.modelId)

      // Create one page per test case for parallel execution
      const contexts = await Promise.all(cases.map(() =>
        browser.newContext({ viewport: { width: 1280, height: 720 }, baseURL: appUrl })
      ))
      const pages = await Promise.all(contexts.map(ctx => ctx.newPage()))

      log(`Running ${totalTests} tests in parallel...`)
      const startTime = Date.now()

      const results: TestResult[] = await Promise.all(
        cases.map((tc, i) => {
          log(`[${i + 1}/${totalTests}] Started: ${tc.name}`)
          // Cap AI steps to roughly 2x the test steps — enough for execution + verification, avoids runaway token usage
          const maxSteps = Math.max(tc.steps.length * 2, 10)
          return executeTestCase(tc, pages[i], aiService, appUrl, customContext, () => {}, maxSteps)
            .then(result => {
              const status = result.status.toUpperCase()
              const dur = (result.duration / 1000).toFixed(1)
              log(`[${i + 1}/${totalTests}] ${status}: ${tc.name} (${dur}s)`)
              return result
            })
        })
      )

      // Close all contexts
      await Promise.all(contexts.map(ctx => ctx.close().catch(() => {})))

      const runResult: TestRunResult = {
        results,
        totalDuration: Date.now() - startTime,
        passed: results.filter(r => r.status === 'pass').length,
        failed: results.filter(r => r.status === 'fail').length,
        errors: results.filter(r => r.status === 'error').length
      }

      log(`Done: ${runResult.passed} passed, ${runResult.failed} failed, ${runResult.errors} errors (${(runResult.totalDuration / 1000).toFixed(1)}s)`)

      // Strip base64 screenshots to avoid bloating the response
      const stripped = {
        ...runResult,
        results: runResult.results.map(r => ({
          ...r,
          screenshots: [],
          stepResults: r.stepResults.map(sr => ({
            ...sr,
            screenshot: undefined
          }))
        }))
      }

      return {
        content: [{ type: 'text' as const, text: JSON.stringify(stripped, null, 2) }]
      }
    } catch (error) {
      return {
        content: [{ type: 'text' as const, text: JSON.stringify({ error: String(error) }) }],
        isError: true
      }
    } finally {
      await closeBrowser()
    }
  })

  return server
}

function parseBody(req: IncomingMessage): Promise<unknown> {
  return new Promise((resolve, reject) => {
    let data = ''
    req.on('data', (chunk: Buffer) => { data += chunk.toString() })
    req.on('end', () => {
      try {
        resolve(data ? JSON.parse(data) : undefined)
      } catch (e) {
        reject(e)
      }
    })
    req.on('error', reject)
  })
}

async function handleMcpRequest(req: IncomingMessage, res: ServerResponse): Promise<void> {
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, mcp-session-id, Last-Event-ID, mcp-protocol-version')
  res.setHeader('Access-Control-Expose-Headers', 'mcp-session-id, mcp-protocol-version')

  if (req.method === 'OPTIONS') {
    res.writeHead(204)
    res.end()
    return
  }

  const sessionId = req.headers['mcp-session-id'] as string | undefined

  if (req.method === 'POST') {
    const body = await parseBody(req)

    if (sessionId && transports.has(sessionId)) {
      await transports.get(sessionId)!.handleRequest(req, res, body)
    } else if (!sessionId) {
      // Initialize new session
      const transport = new StreamableHTTPServerTransport({
        sessionIdGenerator: () => randomUUID(),
        onsessioninitialized: (id) => {
          transports.set(id, transport)
        }
      })
      transport.onclose = () => {
        const id = transport.sessionId
        if (id) transports.delete(id)
      }
      const server = createMcpServerInstance()
      await server.connect(transport)
      await transport.handleRequest(req, res, body)
    } else {
      res.writeHead(400, { 'Content-Type': 'application/json' })
      res.end(JSON.stringify({
        jsonrpc: '2.0',
        error: { code: -32000, message: 'Invalid or expired session' },
        id: null
      }))
    }
  } else if (req.method === 'GET') {
    if (sessionId && transports.has(sessionId)) {
      await transports.get(sessionId)!.handleRequest(req, res)
    } else {
      res.writeHead(400, { 'Content-Type': 'application/json' })
      res.end(JSON.stringify({
        jsonrpc: '2.0',
        error: { code: -32000, message: 'Invalid or missing session' },
        id: null
      }))
    }
  } else if (req.method === 'DELETE') {
    if (sessionId && transports.has(sessionId)) {
      const transport = transports.get(sessionId)!
      await transport.handleRequest(req, res)
    } else {
      res.writeHead(400, { 'Content-Type': 'application/json' })
      res.end(JSON.stringify({
        jsonrpc: '2.0',
        error: { code: -32000, message: 'Invalid or missing session' },
        id: null
      }))
    }
  } else {
    res.writeHead(405)
    res.end()
  }
}

export function startMcpServer(port = DEFAULT_PORT): void {
  if (httpServer) return

  const p = parseInt(process.env.MCP_PORT || String(port), 10)

  httpServer = createServer(async (req, res) => {
    if (req.url === '/mcp' || req.url?.startsWith('/mcp?')) {
      try {
        await handleMcpRequest(req, res)
      } catch (error) {
        console.error('[MCP] Request error:', error)
        if (!res.headersSent) {
          res.writeHead(500, { 'Content-Type': 'application/json' })
          res.end(JSON.stringify({ error: 'Internal server error' }))
        }
      }
    } else {
      res.writeHead(404)
      res.end()
    }
  })

  httpServer.listen(p, '127.0.0.1', () => {
    console.log(`[MCP] Server running on http://127.0.0.1:${p}/mcp`)
  })
}

export function stopMcpServer(): void {
  for (const transport of transports.values()) {
    transport.close().catch(() => {})
  }
  transports.clear()

  if (httpServer) {
    httpServer.close()
    httpServer = null
  }
}
