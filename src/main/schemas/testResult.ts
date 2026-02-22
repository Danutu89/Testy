import { z } from 'zod'

export const ConsoleLogSchema = z.object({
  level: z.enum(['error', 'warn', 'info', 'log', 'debug']),
  text: z.string(),
  url: z.string().optional(),
  lineNumber: z.number().optional()
})

export const NetworkEventSchema = z.object({
  url: z.string(),
  method: z.string(),
  status: z.number(),
  statusText: z.string(),
  resourceType: z.string(),
  failed: z.boolean(),
  failureText: z.string().optional()
})

export const PageErrorSchema = z.object({
  message: z.string(),
  stack: z.string().optional()
})

export const StepResultSchema = z.object({
  stepNumber: z.number(),
  action: z.string(),
  target: z.string(),
  status: z.enum(['pass', 'fail', 'error', 'skipped']),
  message: z.string().optional(),
  screenshot: z.string().optional().describe('Base64 screenshot data')
})

export const TestResultSchema = z.object({
  testCaseId: z.string(),
  testCaseName: z.string(),
  status: z.enum(['pass', 'fail', 'error']),
  duration: z.number().describe('Duration in milliseconds'),
  screenshots: z.array(z.string()).describe('Base64 screenshot data'),
  errorDetails: z.string().optional(),
  stepResults: z.array(StepResultSchema),
  consoleLogs: z.array(ConsoleLogSchema).default([]),
  networkErrors: z.array(NetworkEventSchema).default([]),
  pageErrors: z.array(PageErrorSchema).default([])
})

export const TestRunResultSchema = z.object({
  results: z.array(TestResultSchema),
  totalDuration: z.number(),
  passed: z.number(),
  failed: z.number(),
  errors: z.number()
})

export type ConsoleLog = z.infer<typeof ConsoleLogSchema>
export type NetworkEvent = z.infer<typeof NetworkEventSchema>
export type PageError = z.infer<typeof PageErrorSchema>
export type StepResult = z.infer<typeof StepResultSchema>
export type TestResult = z.infer<typeof TestResultSchema>
export type TestRunResult = z.infer<typeof TestRunResultSchema>
