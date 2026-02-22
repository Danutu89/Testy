import type { AppAnalysis } from '../main/schemas/analysis'
import type { TestPlan } from '../main/schemas/testPlan'
import type { TestRunResult } from '../main/schemas/testResult'
import type { TestProgress } from '../main/services/testExecutor'

export interface AppSettings {
  apiKey: string
  modelId: string
  headless: boolean
  recentProjects: string[]
}

export interface ProjectInfo {
  files: { path: string; content: string }[]
  framework: string
  fileCount: number
  totalSize: number
}

export interface ModelInfo {
  id: string
  name: string
  context_length: number
  pricing: { prompt: string; completion: string }
}

export interface ExplorationEvent {
  step: number
  message: string
}

export interface BrowserAutoAPI {
  // Project
  selectProjectFolder: () => Promise<string | null>
  readProject: (path: string) => Promise<ProjectInfo>

  // Analysis
  analyzeProject: (path: string, settings: AppSettings) => Promise<AppAnalysis>
  saveAnalysis: (projectPath: string, analysis: AppAnalysis) => Promise<boolean>
  loadAnalysis: (projectPath: string) => Promise<AppAnalysis | null>
  onAnalysisExploring: (cb: (event: ExplorationEvent) => void) => () => void

  // Testing
  generateTests: (analysis: AppAnalysis, settings: AppSettings, customContext?: string) => Promise<TestPlan>
  executeTests: (testPlan: TestPlan, appUrl: string, settings: AppSettings, customContext?: string) => Promise<TestRunResult>
  stopTests: () => void
  onTestProgress: (cb: (progress: TestProgress) => void) => () => void
  saveTestPlan: (projectPath: string, testPlan: TestPlan) => Promise<boolean>
  loadTestPlan: (projectPath: string) => Promise<TestPlan | null>

  // Settings
  getSettings: () => Promise<AppSettings>
  saveSettings: (settings: AppSettings) => Promise<boolean>

  // Models
  fetchModels: () => Promise<ModelInfo[]>
}
