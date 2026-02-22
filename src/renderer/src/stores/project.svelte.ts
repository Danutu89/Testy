import type { AppAnalysis } from '../../../main/schemas/analysis'
import type { ProjectInfo, ExplorationEvent } from '../../../preload/types'
import { settings, saveSettings } from './settings.svelte'
import { tests } from './tests.svelte'

export const project = $state<{
  folderPath: string | null
  projectName: string
  framework: string
  info: ProjectInfo | null
  analysis: AppAnalysis | null
  analyzing: boolean
  explorationLog: ExplorationEvent[]
  error: string | null
}>({
  folderPath: null,
  projectName: '',
  framework: '',
  info: null,
  analysis: null,
  analyzing: false,
  explorationLog: [],
  error: null
})

export async function selectProject(): Promise<void> {
  const path = await window.api.selectProjectFolder()
  if (!path) return

  project.folderPath = path
  project.projectName = path.split('/').pop() || path.split('\\').pop() || path
  project.analysis = null
  project.error = null

  try {
    project.info = await window.api.readProject(path)
    project.framework = project.info.framework

    // Load saved analysis if available
    const saved = await window.api.loadAnalysis(path)
    if (saved) {
      project.analysis = saved
    }

    // Load saved test plan if available
    const savedPlan = await window.api.loadTestPlan(path)
    if (savedPlan) {
      tests.plan = savedPlan
    }

    // Update recent projects
    const filtered = settings.recentProjects.filter(p => p !== path)
    settings.recentProjects = [path, ...filtered].slice(0, 10)
    await saveSettings()
  } catch (e) {
    project.error = String(e)
  }
}

export async function analyzeProject(): Promise<void> {
  if (!project.folderPath) return

  project.analyzing = true
  project.error = null
  project.analysis = null
  project.explorationLog = []

  const cleanup = window.api.onAnalysisExploring((event) => {
    project.explorationLog = [...project.explorationLog, event]
  })

  try {
    const analysis = await window.api.analyzeProject(project.folderPath, $state.snapshot(settings))
    project.analysis = analysis

    // Persist to disk
    await window.api.saveAnalysis(project.folderPath, analysis)
  } catch (e) {
    project.error = String(e)
  } finally {
    project.analyzing = false
    cleanup()
  }
}
