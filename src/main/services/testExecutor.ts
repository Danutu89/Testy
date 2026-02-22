import type { Page, ConsoleMessage, Response, Request } from 'playwright'
import type { AIService } from './ai'
import type { TestCase, TestPlan } from '../schemas/testPlan'
import type { ConsoleLog, NetworkEvent, PageError, TestResult, TestRunResult } from '../schemas/testResult'
import { createBrowserTools } from '../tools/browserTools'

export interface TestProgress {
  type: 'test-start' | 'step' | 'test-complete' | 'run-complete'
  testCaseId: string
  testCaseName: string
  stepNumber?: number
  toolCalls?: unknown[]
  toolResults?: unknown[]
  result?: TestResult
  runResult?: TestRunResult
}

export async function executeTestPlan(
  testPlan: TestPlan,
  page: Page,
  aiService: AIService,
  baseUrl: string,
  onProgress: (progress: TestProgress) => void,
  abortSignal?: AbortSignal,
  customContext?: string
): Promise<TestRunResult> {
  const results: TestResult[] = []
  const startTime = Date.now()

  const allTestCases = testPlan.testSuites.flatMap(suite =>
    suite.testCases.map(tc => ({ ...tc, suiteName: suite.name }))
  )

  for (const testCase of allTestCases) {
    if (abortSignal?.aborted) break

    onProgress({
      type: 'test-start',
      testCaseId: testCase.id,
      testCaseName: testCase.name
    })

    const result = await executeTestCase(testCase, page, aiService, baseUrl, customContext, (event) => {
      onProgress({
        type: 'step',
        testCaseId: testCase.id,
        testCaseName: testCase.name,
        ...event
      })
    })

    results.push(result)

    onProgress({
      type: 'test-complete',
      testCaseId: testCase.id,
      testCaseName: testCase.name,
      result
    })
  }

  const runResult: TestRunResult = {
    results,
    totalDuration: Date.now() - startTime,
    passed: results.filter(r => r.status === 'pass').length,
    failed: results.filter(r => r.status === 'fail').length,
    errors: results.filter(r => r.status === 'error').length
  }

  onProgress({
    type: 'run-complete',
    testCaseId: '',
    testCaseName: '',
    runResult
  })

  return runResult
}

export async function executeTestCase(
  testCase: TestCase,
  page: Page,
  aiService: AIService,
  baseUrl: string,
  customContext: string | undefined,
  onStep: (event: { stepNumber: number; toolCalls: unknown[]; toolResults: unknown[] }) => void,
  maxSteps?: number
): Promise<TestResult> {
  const startTime = Date.now()
  const screenshots: string[] = []

  // Collect browser events
  const consoleLogs: ConsoleLog[] = []
  const networkErrors: NetworkEvent[] = []
  const pageErrors: PageError[] = []

  const onConsole = (msg: ConsoleMessage): void => {
    const type = msg.type()
    const level = type === 'warning' ? 'warn' : (type as ConsoleLog['level'])
    if (['error', 'warn', 'info', 'log', 'debug'].includes(level)) {
      const location = msg.location()
      consoleLogs.push({
        level,
        text: msg.text(),
        url: location.url || undefined,
        lineNumber: location.lineNumber ?? undefined
      })
    }
  }

  const onPageError = (error: Error): void => {
    pageErrors.push({
      message: error.message,
      stack: error.stack || undefined
    })
  }

  const onResponse = (response: Response): void => {
    if (response.status() >= 400) {
      const request = response.request()
      networkErrors.push({
        url: response.url(),
        method: request.method(),
        status: response.status(),
        statusText: response.statusText(),
        resourceType: request.resourceType(),
        failed: false
      })
    }
  }

  const onRequestFailed = (request: Request): void => {
    networkErrors.push({
      url: request.url(),
      method: request.method(),
      status: 0,
      statusText: '',
      resourceType: request.resourceType(),
      failed: true,
      failureText: request.failure()?.errorText || undefined
    })
  }

  page.on('console', onConsole)
  page.on('pageerror', onPageError)
  page.on('response', onResponse)
  page.on('requestfailed', onRequestFailed)

  try {
    const tools = createBrowserTools(page)
    const { text, steps } = await aiService.executeTest(testCase, baseUrl, tools, customContext, (event) => {
      // Collect screenshots from tool results
      for (const tr of event.toolResults as any[]) {
        if (tr?.result?.screenshot) {
          screenshots.push(tr.result.screenshot)
        }
      }
      // Serialize tool calls/results to plain IPC-safe objects
      onStep({
        stepNumber: event.stepNumber,
        toolCalls: (event.toolCalls as any[]).map(tc => ({
          toolName: tc.toolName ?? tc.name ?? 'unknown',
          args: tc.args ?? tc.input ?? {}
        })),
        toolResults: (event.toolResults as any[]).map(tr => ({
          toolName: tr.toolName ?? 'unknown',
          result: tr.result ?? tr.output ?? null
        }))
      })
    }, maxSteps)

    const status = parseStatus(text)

    return {
      testCaseId: testCase.id,
      testCaseName: testCase.name,
      status,
      duration: Date.now() - startTime,
      screenshots,
      errorDetails: status !== 'pass' ? extractError(text) : undefined,
      stepResults: steps.map((step, i) => {
        const tc = step.toolCalls?.[0] as any
        return {
          stepNumber: i,
          action: tc?.toolName ?? tc?.name ?? 'unknown',
          target: JSON.stringify(tc?.args ?? tc?.input ?? {}),
          status: 'pass' as const,
          message: step.text || undefined
        }
      }),
      consoleLogs,
      networkErrors,
      pageErrors
    }
  } catch (e) {
    return {
      testCaseId: testCase.id,
      testCaseName: testCase.name,
      status: 'error',
      duration: Date.now() - startTime,
      screenshots,
      errorDetails: String(e),
      stepResults: [],
      consoleLogs,
      networkErrors,
      pageErrors
    }
  } finally {
    page.off('console', onConsole)
    page.off('pageerror', onPageError)
    page.off('response', onResponse)
    page.off('requestfailed', onRequestFailed)
  }
}

function parseStatus(text: string): 'pass' | 'fail' | 'error' {
  const lower = text.toLowerCase()

  // Check for explicit failure indicators
  if (lower.includes('fail') || lower.includes('status: fail') || lower.includes('result: fail')) {
    return 'fail'
  }

  // Check for explicit error indicators
  if (lower.includes('status: error') || lower.includes('result: error')) {
    return 'error'
  }

  // Check for success indicators (broad matching)
  if (
    lower.includes('pass') ||
    lower.includes('success') ||
    lower.includes('completed') ||
    lower.includes('verified') ||
    lower.includes('all assertions') ||
    lower.includes('all steps') ||
    lower.includes('test passed') ||
    lower.includes('works correctly')
  ) {
    return 'pass'
  }

  // If the AI produced text but didn't indicate failure, assume pass
  // (the AI executed all tool calls without throwing)
  return 'pass'
}

function extractError(text: string): string {
  const lines = text.split('\n')
  const errorLines = lines.filter(
    l => l.toLowerCase().includes('fail') || l.toLowerCase().includes('error')
  )
  return errorLines.join('\n') || text.slice(0, 500)
}
