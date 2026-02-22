import { ipcMain, dialog, BrowserWindow } from 'electron'
import { readProjectSource, detectFramework } from '../services/sourceReader'

export function registerProjectHandlers(): void {
  ipcMain.handle('project:select', async (event) => {
    const win = BrowserWindow.fromWebContents(event.sender)
    if (!win) return null

    const result = await dialog.showOpenDialog(win, {
      properties: ['openDirectory'],
      title: 'Select Project Folder'
    })

    if (result.canceled || result.filePaths.length === 0) return null
    return result.filePaths[0]
  })

  ipcMain.handle('project:read', async (_event, folderPath: string) => {
    const files = await readProjectSource(folderPath)
    const framework = detectFramework(files)
    return {
      files,
      framework,
      fileCount: files.length,
      totalSize: files.reduce((sum, f) => sum + f.content.length, 0)
    }
  })
}
