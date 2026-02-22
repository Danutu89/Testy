import { ipcMain, BrowserWindow } from 'electron'
import { createAIService } from '../services/ai'
import type { AppSettings } from './settings'

let currentAnalysisAbort: AbortController | null = null

export function registerAnalysisHandlers(): void {
  ipcMain.handle('analysis:start', async (event, folderPath: string, settings: AppSettings) => {
    const win = BrowserWindow.fromWebContents(event.sender)
    if (!win) throw new Error('No window')

    if (!settings.apiKey) throw new Error('API key not configured')

    currentAnalysisAbort?.abort()
    currentAnalysisAbort = new AbortController()

    const aiService = createAIService(settings.apiKey, settings.modelId)

    const analysis = await aiService.analyzeProject(
      folderPath,
      (explorationEvent) => {
        if (!win.isDestroyed()) {
          win.webContents.send('analysis:exploring', explorationEvent)
        }
      }
    )

    currentAnalysisAbort = null
    return analysis
  })

  ipcMain.on('analysis:stop', () => {
    currentAnalysisAbort?.abort()
    currentAnalysisAbort = null
  })
}
