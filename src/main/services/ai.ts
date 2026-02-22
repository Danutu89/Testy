import { createOpenRouter } from '@openrouter/ai-sdk-provider'
import { generateText, stepCountIs, type ToolSet } from 'ai'
import { AppAnalysisSchema, type AppAnalysis } from '../schemas/analysis'
import { TestPlanSchema, type TestPlan } from '../schemas/testPlan'
import { createFilesystemTools } from '../tools/filesystemTools'
import type { TestCase } from '../schemas/testPlan'

export interface ExplorationEvent {
  step: number
  message: string
}

/** Safely extract a string arg from tool call args (handles string or object) */
function getArg(args: unknown, key: string): string {
  if (!args) return ''
  if (typeof args === 'string') {
    try {
      return String((JSON.parse(args) as Record<string, unknown>)[key] ?? '')
    } catch {
      return ''
    }
  }
  if (typeof args === 'object') {
    return String((args as Record<string, unknown>)[key] ?? '')
  }
  return ''
}

/** Extract JSON from model output that might be wrapped in markdown code fences */
function extractJSON(text: string): string {
  const trimmed = text.trim()
  // Try markdown code block
  const match = trimmed.match(/```(?:json)?\s*\n?([\s\S]*?)\n?\s*```/)
  if (match) return match[1].trim()
  // Raw JSON
  if (trimmed.startsWith('{') || trimmed.startsWith('[')) return trimmed
  // Find JSON object in surrounding text
  const jsonStart = trimmed.indexOf('{')
  const jsonEnd = trimmed.lastIndexOf('}')
  if (jsonStart !== -1 && jsonEnd > jsonStart) {
    return trimmed.substring(jsonStart, jsonEnd + 1)
  }
  return trimmed
}

/** Parse model output as JSON with schema validation, retry once if it fails */
async function parseModelJSON<T>(
  text: string,
  schema: { parse: (data: unknown) => T },
  retryFn: () => Promise<string>
): Promise<T> {
  // First attempt
  try {
    const jsonText = extractJSON(text)
    return schema.parse(JSON.parse(jsonText))
  } catch (firstError) {
    // Retry once
    console.warn('JSON parse failed on first attempt, retrying...', firstError)
    const retryText = await retryFn()
    try {
      const jsonText = extractJSON(retryText)
      return schema.parse(JSON.parse(jsonText))
    } catch (retryError) {
      throw new Error(
        `Failed to generate valid JSON after 2 attempts.\n` +
        `Last error: ${retryError instanceof Error ? retryError.message : String(retryError)}\n` +
        `Model output started with: ${text.substring(0, 200)}...`
      )
    }
  }
}

export function createAIService(apiKey: string, modelId: string) {
  const openrouter = createOpenRouter({ apiKey })
  const model = openrouter(modelId)

  return {
    async analyzeProject(
      folderPath: string,
      onExploring?: (event: ExplorationEvent) => void
    ) {
      const fsTools = createFilesystemTools(folderPath)

      // Phase 1: AI explores the project using filesystem tools
      const exploration = await generateText({
        model,
        tools: fsTools,
        toolChoice: 'auto',
        stopWhen: stepCountIs(30),
        system: `You are an expert software analyst with access to filesystem tools.
Your goal is to thoroughly understand a web application project by exploring its source code.

Strategy:
1. Start by listing the root directory and reading package.json to understand the tech stack
2. Explore the source directory structure (src/, app/, pages/, lib/, components/, etc.)
3. Read key entry points (index.ts, main.ts, App.tsx/svelte/vue, etc.)
4. Read route definitions, page components, and layouts
5. Read form components and their validation
6. Read API route handlers or service files
7. Follow imports when needed to understand data flow

Be selective and efficient:
- Focus on source code, not config or test files
- Read the most important files first
- Skip files that are clearly auto-generated or boilerplate
- Don't read every file — read enough to understand the app's structure, routes, features, and user flows

When you have gathered enough understanding, stop using tools and write a comprehensive summary covering:
- App name, type, and tech stack
- All routes/pages with their purposes
- Key user flows (step by step)
- Forms and their fields
- API endpoints`,
        messages: [
          {
            role: 'user',
            content: `Explore and analyze this web application project. Start by listing the root directory and reading package.json.`
          }
        ],
        onStepFinish(event) {
          if (!onExploring) return
          const messages: string[] = []
          if (event.toolCalls) {
            for (const tc of event.toolCalls as Array<{
              toolName: string
              args: unknown
            }>) {
              const path = getArg(tc.args, 'path')
              const dir = getArg(tc.args, 'directory')
              if (tc.toolName === 'readFile')
                messages.push(`Reading ${path || 'file'}`)
              else if (tc.toolName === 'listDirectory')
                messages.push(`Exploring ${path || dir || '.'}`)
              else if (tc.toolName === 'findFiles') {
                const ext = getArg(tc.args, 'extension')
                const name = getArg(tc.args, 'nameContains')
                messages.push(
                  `Finding ${ext || ''} files${name ? ` matching "${name}"` : ''}`
                )
              } else if (tc.toolName === 'searchContent')
                messages.push(`Searching for "${getArg(tc.args, 'pattern')}"`)
            }
          }
          onExploring({
            step: event.stepNumber,
            message: messages.join(', ') || 'Analyzing...'
          })
        },
        maxOutputTokens: 4096
      })

      // Signal structuring phase
      onExploring?.({ step: -1, message: 'Generating structured analysis...' })

      // Phase 2: Convert exploration summary into structured JSON
      const jsonSystemPrompt = `You are a data formatting assistant. Convert the provided project analysis into a JSON object.

CRITICAL: Output ONLY a valid JSON object. No markdown, no explanations, no code fences, no text before or after. Start with { and end with }.

The JSON must have this exact structure:
{"appName":"string","appType":"string","techStack":["string"],"routes":[{"path":"string","component":"string","description":"string","requiresAuth":false}],"userFlows":[{"name":"string","description":"string","steps":["string"],"involvedRoutes":["string"]}],"forms":[{"name":"string","fields":[{"name":"string","type":"string","required":false,"validation":["string"]}],"submitAction":"string"}],"apiEndpoints":[{"method":"GET","path":"string","description":"string"}]}`

      const callPhase2 = async () => {
        const r = await generateText({
          model,
          system: jsonSystemPrompt,
          prompt: exploration.text,
          maxOutputTokens: 8192
        })
        return r.text
      }

      const firstResult = await callPhase2()
      return await parseModelJSON(firstResult, AppAnalysisSchema, callPhase2) as AppAnalysis
    },

    async generateTestPlan(analysis: AppAnalysis, customContext?: string) {
      const testPlanSystemPrompt = `You are an expert QA engineer. Generate focused E2E test cases for the given application analysis.

CRITICAL RULES:
1. Output ONLY a valid JSON object. No markdown, no explanations, no code fences. Start with { and end with }.
2. Keep it concise: max 3-5 test suites, max 3-4 test cases per suite, max 6-8 steps per test case.
3. Focus on the most important user flows — login, core features, critical paths.
4. Use short descriptions and step values. Do NOT write lengthy text in any field.
5. Each step target should be a CSS selector, role, or text-based locator — keep them short.

The JSON must have this exact structure:
{"testSuites":[{"name":"string","priority":"critical|high|medium|low","testCases":[{"id":"unique-id","name":"string","description":"string","preconditions":["string"],"steps":[{"action":"navigate|click|fill|assert|wait|screenshot|select|pressKey","target":"CSS selector or description","value":"optional string","assertion":"optional string"}],"expectedOutcome":"string"}]}]}`

      const analysisJson = JSON.stringify(analysis)

      let userPrompt = `Generate a focused E2E test plan for this application. Keep output compact — max 5 suites, 4 cases each, 8 steps each.\n\n${analysisJson}`

      if (customContext?.trim()) {
        userPrompt += `\n\nAdditional context from the user (account credentials, test data, custom instructions — use these in the generated test steps):\n${customContext.trim()}`
      }

      const callGenerate = async () => {
        const r = await generateText({
          model,
          system: testPlanSystemPrompt,
          prompt: userPrompt,
          maxOutputTokens: 16384
        })
        return r.text
      }

      const firstResult = await callGenerate()
      return await parseModelJSON(firstResult, TestPlanSchema, callGenerate) as TestPlan
    },

    async executeTest(
      testCase: TestCase,
      baseUrl: string,
      browserTools: ToolSet,
      customContext?: string,
      onStep?: (event: {
        stepNumber: number
        toolCalls: unknown[]
        toolResults: unknown[]
      }) => void,
      maxSteps = 50
    ) {
      let userPrompt = `Execute this test case:

Test: ${testCase.name}
Description: ${testCase.description}
Preconditions: ${testCase.preconditions.join(', ') || 'None'}

Steps:
${testCase.steps.map((s, i) => `${i + 1}. [${s.action}] ${s.target}${s.value ? ` → "${s.value}"` : ''}${s.assertion ? ` (assert: ${s.assertion})` : ''}`).join('\n')}

Expected outcome: ${testCase.expectedOutcome}`

      if (customContext?.trim()) {
        userPrompt += `\n\nAdditional context (credentials, test data, special instructions):\n${customContext.trim()}`
      }

      userPrompt += `\n\nBegin executing now. Start by navigating to the appropriate page.`

      const { text, steps } = await generateText({
        model,
        tools: browserTools,
        toolChoice: 'auto',
        stopWhen: stepCountIs(maxSteps),
        system: `You are a browser test executor. You have access to browser automation tools to interact with a web application at ${baseUrl}.

Execute the test case step by step. For each step:
1. Use the appropriate browser tool to perform the action
2. Verify the result matches expectations
3. Take screenshots at key moments

If a step fails, try reasonable recovery (wait, retry once) before reporting failure.
After completing all steps, provide a clear summary: PASS if all assertions succeeded, FAIL with details if any assertion failed, ERROR if something unexpected happened.`,
        messages: [
          {
            role: 'user',
            content: userPrompt
          }
        ],
        onStepFinish(event) {
          if (onStep) {
            onStep({
              stepNumber: event.stepNumber,
              toolCalls: event.toolCalls as unknown[],
              toolResults: event.toolResults as unknown[]
            })
          }
        },
        maxOutputTokens: 4096
      })

      return { text, steps }
    }
  }
}

export type AIService = ReturnType<typeof createAIService>
