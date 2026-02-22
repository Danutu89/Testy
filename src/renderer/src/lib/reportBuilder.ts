import type { TestResult, TestRunResult } from '../../../main/schemas/testResult'
import { formatDuration } from './utils'

export function buildTestReport(result: TestResult): string {
  const lines: string[] = []

  lines.push(`## Test: ${result.testCaseName}`)
  lines.push(`**Status**: ${result.status} | **Duration**: ${formatDuration(result.duration)}`)
  lines.push('')

  if (result.stepResults.length > 0) {
    lines.push('### Steps Executed')
    for (const step of result.stepResults) {
      const status = step.status === 'pass' ? 'OK' : step.status.toUpperCase()
      lines.push(`${step.stepNumber + 1}. [${step.action}] ${step.target} — ${status}`)
    }
    lines.push('')
  }

  const consoleErrors = result.consoleLogs?.filter(l => l.level === 'error' || l.level === 'warn') ?? []
  if (consoleErrors.length > 0) {
    lines.push('### Console Errors')
    for (const log of consoleErrors) {
      const loc = log.url ? ` (${log.url}${log.lineNumber != null ? ':' + log.lineNumber : ''})` : ''
      lines.push(`- [${log.level.toUpperCase()}] ${log.text}${loc}`)
    }
    lines.push('')
  }

  if (result.networkErrors && result.networkErrors.length > 0) {
    lines.push('### Network Errors')
    for (const ne of result.networkErrors) {
      if (ne.failed) {
        lines.push(`- ${ne.method} ${ne.url} → FAILED: ${ne.failureText || 'unknown'}`)
      } else {
        lines.push(`- ${ne.method} ${ne.url} → ${ne.status} ${ne.statusText}`)
      }
    }
    lines.push('')
  }

  if (result.pageErrors && result.pageErrors.length > 0) {
    lines.push('### Runtime Errors')
    for (const pe of result.pageErrors) {
      lines.push(`- ${pe.message}`)
      if (pe.stack) {
        lines.push(`  \`\`\``)
        lines.push(`  ${pe.stack}`)
        lines.push(`  \`\`\``)
      }
    }
    lines.push('')
  }

  if (result.errorDetails) {
    lines.push('### Error Details')
    lines.push(result.errorDetails)
    lines.push('')
  }

  return lines.join('\n')
}

export function buildRunReport(runResult: TestRunResult): string {
  const lines: string[] = []

  lines.push('# Test Run Report')
  lines.push(
    `**Passed**: ${runResult.passed} | **Failed**: ${runResult.failed} | **Errors**: ${runResult.errors} | **Duration**: ${formatDuration(runResult.totalDuration)}`
  )
  lines.push('')

  for (const result of runResult.results) {
    lines.push('---')
    lines.push('')
    lines.push(buildTestReport(result))
  }

  return lines.join('\n')
}
