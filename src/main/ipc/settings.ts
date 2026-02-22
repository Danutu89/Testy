import { ipcMain, app } from 'electron'
import { readFile, writeFile, mkdir } from 'fs/promises'
import { join } from 'path'
import { existsSync } from 'fs'
import { createHash } from 'crypto'

export interface AppSettings {
  apiKey: string
  modelId: string
  headless: boolean
  recentProjects: string[]
}

const DEFAULT_SETTINGS: AppSettings = {
  apiKey: '',
  modelId: 'anthropic/claude-sonnet-4-5',
  headless: false,
  recentProjects: []
}

function getSettingsPath(): string {
  return join(app.getPath('userData'), 'settings.json')
}

export async function loadSettings(): Promise<AppSettings> {
  const settingsPath = getSettingsPath()
  try {
    if (existsSync(settingsPath)) {
      const data = await readFile(settingsPath, 'utf-8')
      return { ...DEFAULT_SETTINGS, ...JSON.parse(data) }
    }
  } catch {
    // Return defaults on error
  }
  return { ...DEFAULT_SETTINGS }
}

async function saveSettings(settings: AppSettings): Promise<void> {
  const settingsPath = getSettingsPath()
  const dir = join(settingsPath, '..')
  if (!existsSync(dir)) {
    await mkdir(dir, { recursive: true })
  }
  await writeFile(settingsPath, JSON.stringify(settings, null, 2), 'utf-8')
}

export function addRecentProject(settings: AppSettings, path: string): AppSettings {
  const filtered = settings.recentProjects.filter(p => p !== path)
  return {
    ...settings,
    recentProjects: [path, ...filtered].slice(0, 10)
  }
}

function getAnalysisDir(): string {
  return join(app.getPath('userData'), 'analyses')
}

function getAnalysisPath(projectPath: string): string {
  const hash = createHash('md5').update(projectPath).digest('hex')
  return join(getAnalysisDir(), `${hash}.json`)
}

function getTestPlanDir(): string {
  return join(app.getPath('userData'), 'testplans')
}

function getTestPlanPath(projectPath: string): string {
  const hash = createHash('md5').update(projectPath).digest('hex')
  return join(getTestPlanDir(), `${hash}.json`)
}

export function registerSettingsHandlers(): void {
  // Analysis persistence
  ipcMain.handle('analysis:save', async (_event, projectPath: string, analysis: unknown) => {
    const dir = getAnalysisDir()
    if (!existsSync(dir)) {
      await mkdir(dir, { recursive: true })
    }
    const filePath = getAnalysisPath(projectPath)
    await writeFile(filePath, JSON.stringify({ projectPath, analysis, savedAt: Date.now() }, null, 2), 'utf-8')
    return true
  })

  ipcMain.handle('analysis:load', async (_event, projectPath: string) => {
    const filePath = getAnalysisPath(projectPath)
    try {
      if (existsSync(filePath)) {
        const data = JSON.parse(await readFile(filePath, 'utf-8'))
        return data.analysis
      }
    } catch {
      // Return null if can't load
    }
    return null
  })


  // Test plan persistence
  ipcMain.handle('testplan:save', async (_event, projectPath: string, testPlan: unknown) => {
    const dir = getTestPlanDir()
    if (!existsSync(dir)) {
      await mkdir(dir, { recursive: true })
    }
    const filePath = getTestPlanPath(projectPath)
    await writeFile(filePath, JSON.stringify({ projectPath, testPlan, savedAt: Date.now() }, null, 2), 'utf-8')
    return true
  })

  ipcMain.handle('testplan:load', async (_event, projectPath: string) => {
    const filePath = getTestPlanPath(projectPath)
    try {
      if (existsSync(filePath)) {
        const data = JSON.parse(await readFile(filePath, 'utf-8'))
        return data.testPlan
      }
    } catch {
      // Return null if can't load
    }
    return null
  })

  ipcMain.handle('settings:get', async () => {
    return await loadSettings()
  })

  ipcMain.handle('settings:save', async (_event, settings: AppSettings) => {
    await saveSettings(settings)
    return true
  })

  ipcMain.handle('models:fetch', async (_event) => {
    const settings = await loadSettings()
    if (!settings.apiKey) return []

    try {
      const response = await fetch('https://openrouter.ai/api/v1/models', {
        headers: { Authorization: `Bearer ${settings.apiKey}` }
      })
      const data = await response.json()
      return (data.data || []).map((m: any) => ({
        id: m.id,
        name: m.name,
        context_length: m.context_length,
        pricing: m.pricing
      }))
    } catch {
      return []
    }
  })
}
