import type { TestPlan } from '../../../main/schemas/testPlan'
import type { TestRunResult } from '../../../main/schemas/testResult'
import type { AppAnalysis } from '../../../main/schemas/analysis'
import { settings } from './settings.svelte'
import { project } from './project.svelte'

export interface TestLogEntry {
  timestamp: number
  testCaseId: string
  testCaseName: string
  type: 'start' | 'step' | 'complete'
  stepNumber?: number
  toolCalls?: unknown[]
  toolResults?: unknown[]
  status?: string
}

export const tests = $state<{
  plan: TestPlan | null
  generating: boolean
  runResult: TestRunResult | null
  running: boolean
  currentTestId: string | null
  currentTestName: string | null
  currentStep: number
  logs: TestLogEntry[]
  appUrl: string
  disabledTests: Record<string, boolean>
  error: string | null
  customContext: string
}>({
  plan: null,
  generating: false,
  runResult: null,
  running: false,
  currentTestId: null,
  currentTestName: null,
  currentStep: 0,
  logs: [],
  appUrl: 'http://localhost:3000',
  disabledTests: {},
  error: null,
  customContext: ''
})

export async function generateTestPlan(analysis: AppAnalysis): Promise<void> {
  tests.generating = true
  tests.error = null
  tests.plan = null

  try {
    const customCtx = tests.customContext.trim() || undefined
    tests.plan = await window.api.generateTests($state.snapshot(analysis) as AppAnalysis, $state.snapshot(settings), customCtx)

    // Persist test plan to disk
    if (tests.plan && project.folderPath) {
      await window.api.saveTestPlan(project.folderPath, $state.snapshot(tests.plan) as TestPlan)
    }
  } catch (e) {
    tests.error = String(e)
  } finally {
    tests.generating = false
  }
}

export async function executeTests(): Promise<void> {
  if (!tests.plan) return

  // Filter out disabled tests — snapshot to get plain objects for IPC
  const snap = $state.snapshot(tests)
  const filteredPlan: TestPlan = {
    testSuites: (snap.plan!.testSuites).map(suite => ({
      ...suite,
      testCases: suite.testCases.filter(tc => !tests.disabledTests[tc.id])
    })).filter(suite => suite.testCases.length > 0)
  }

  tests.running = true
  tests.error = null
  tests.runResult = null
  tests.logs = []
  tests.currentStep = 0

  const cleanup = window.api.onTestProgress((progress) => {
    if (progress.type === 'test-start') {
      tests.currentTestId = progress.testCaseId
      tests.currentTestName = progress.testCaseName
      tests.currentStep = 0
      tests.logs = [
        ...tests.logs,
        {
          timestamp: Date.now(),
          testCaseId: progress.testCaseId,
          testCaseName: progress.testCaseName,
          type: 'start'
        }
      ]
    } else if (progress.type === 'step') {
      tests.currentStep = progress.stepNumber ?? tests.currentStep + 1
      tests.logs = [
        ...tests.logs,
        {
          timestamp: Date.now(),
          testCaseId: progress.testCaseId,
          testCaseName: progress.testCaseName,
          type: 'step',
          stepNumber: progress.stepNumber,
          toolCalls: progress.toolCalls,
          toolResults: progress.toolResults
        }
      ]
    } else if (progress.type === 'test-complete') {
      tests.logs = [
        ...tests.logs,
        {
          timestamp: Date.now(),
          testCaseId: progress.testCaseId,
          testCaseName: progress.testCaseName,
          type: 'complete',
          status: progress.result?.status
        }
      ]
    }
  })

  try {
    const customCtx = tests.customContext.trim() || undefined
    tests.runResult = await window.api.executeTests(filteredPlan, tests.appUrl, $state.snapshot(settings), customCtx)
  } catch (e) {
    tests.error = String(e)
  } finally {
    tests.running = false
    tests.currentTestId = null
    tests.currentTestName = null
    cleanup()
  }
}

export function stopTests(): void {
  window.api.stopTests()
}

export function toggleTest(testId: string): void {
  if (tests.disabledTests[testId]) {
    delete tests.disabledTests[testId]
  } else {
    tests.disabledTests[testId] = true
  }
}
