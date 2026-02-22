import { ipcMain, BrowserWindow } from 'electron'
import { createAIService } from '../services/ai'
import { launchBrowser, createPage, closeBrowser } from '../services/browserManager'
import { executeTestPlan } from '../services/testExecutor'
import type { AppAnalysis } from '../schemas/analysis'
import type { TestPlan } from '../schemas/testPlan'
import type { AppSettings } from './settings'

let currentTestAbort: AbortController | null = null

export function registerTestingHandlers(): void {
  ipcMain.handle(
    'tests:generate',
    async (event, analysis: AppAnalysis, settings: AppSettings, customContext?: string) => {
      const win = BrowserWindow.fromWebContents(event.sender)
      if (!win) throw new Error('No window')

      if (!settings.apiKey) throw new Error('API key not configured')

      const aiService = createAIService(settings.apiKey, settings.modelId)

      return await aiService.generateTestPlan(analysis, customContext)
    }
  )

  ipcMain.handle(
    'tests:execute',
    async (event, testPlan: TestPlan, appUrl: string, settings: AppSettings, customContext?: string) => {
      const win = BrowserWindow.fromWebContents(event.sender)
      if (!win) throw new Error('No window')

      if (!settings.apiKey) throw new Error('API key not configured')

      currentTestAbort?.abort()
      currentTestAbort = new AbortController()

      const aiService = createAIService(settings.apiKey, settings.modelId)

      try {
        await launchBrowser(settings.headless)
        const page = await createPage(appUrl)

        const result = await executeTestPlan(
          testPlan,
          page,
          aiService,
          appUrl,
          (progress) => {
            if (!win.isDestroyed()) {
              win.webContents.send('tests:progress', progress)
            }
          },
          currentTestAbort.signal,
          customContext
        )

        return result
      } finally {
        await closeBrowser()
        currentTestAbort = null
      }
    }
  )

  ipcMain.on('tests:stop', async () => {
    currentTestAbort?.abort()
    currentTestAbort = null
    await closeBrowser()
  })
}
