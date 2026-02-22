import { z } from 'zod'

export const TestStepSchema = z.object({
  action: z.enum(['navigate', 'click', 'fill', 'assert', 'wait', 'screenshot', 'select', 'pressKey']),
  target: z.string().describe('CSS selector, role, text, URL, or element description'),
  value: z.string().optional().describe('Value to fill, text to assert, key to press'),
  assertion: z.string().optional().describe('What to verify after this step')
})

export const TestCaseSchema = z.object({
  id: z.string().describe('Unique test case identifier'),
  name: z.string().describe('Human-readable test name'),
  description: z.string().describe('What this test verifies'),
  preconditions: z.array(z.string()).describe('Required state before running'),
  steps: z.array(TestStepSchema).describe('Ordered test steps'),
  expectedOutcome: z.string().describe('Expected final state after all steps')
})

export const TestSuiteSchema = z.object({
  name: z.string().describe('Test suite name'),
  priority: z.enum(['critical', 'high', 'medium', 'low']),
  testCases: z.array(TestCaseSchema)
})

export const TestPlanSchema = z.object({
  testSuites: z.array(TestSuiteSchema).describe('Organized test suites')
})

export type TestStep = z.infer<typeof TestStepSchema>
export type TestCase = z.infer<typeof TestCaseSchema>
export type TestSuite = z.infer<typeof TestSuiteSchema>
export type TestPlan = z.infer<typeof TestPlanSchema>
