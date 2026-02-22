import type { AppSettings, ModelInfo } from '../../../preload/types'

export const settings = $state<AppSettings>({
  apiKey: '',
  modelId: 'anthropic/claude-sonnet-4-5',
  headless: false,
  recentProjects: []
})

export const models = $state<{ list: ModelInfo[]; loading: boolean }>({
  list: [],
  loading: false
})

export async function loadSettings(): Promise<void> {
  const saved = await window.api.getSettings()
  Object.assign(settings, saved)
}

export async function saveSettings(): Promise<void> {
  await window.api.saveSettings($state.snapshot(settings))
}

export async function fetchModels(): Promise<void> {
  models.loading = true
  try {
    models.list = await window.api.fetchModels()
  } catch (e) {
    console.error('Failed to fetch models:', e)
  } finally {
    models.loading = false
  }
}
