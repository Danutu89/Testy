import { contextBridge, ipcRenderer } from 'electron'
import type { BrowserAutoAPI } from './types'

const api: BrowserAutoAPI = {
  // Project
  selectProjectFolder: () => ipcRenderer.invoke('project:select'),
  readProject: (path) => ipcRenderer.invoke('project:read', path),

  // Analysis
  analyzeProject: (path, settings) => ipcRenderer.invoke('analysis:start', path, settings),
  saveAnalysis: (projectPath, analysis) => ipcRenderer.invoke('analysis:save', projectPath, analysis),
  loadAnalysis: (projectPath) => ipcRenderer.invoke('analysis:load', projectPath),
  onAnalysisExploring: (cb) => {
    const handler = (_event: any, data: any) => cb(data)
    ipcRenderer.on('analysis:exploring', handler)
    return () => ipcRenderer.removeListener('analysis:exploring', handler)
  },

  // Testing
  generateTests: (analysis, settings, customContext) => ipcRenderer.invoke('tests:generate', analysis, settings, customContext),
  executeTests: (testPlan, appUrl, settings, customContext) =>
    ipcRenderer.invoke('tests:execute', testPlan, appUrl, settings, customContext),
  stopTests: () => ipcRenderer.send('tests:stop'),
  onTestProgress: (cb) => {
    const handler = (_event: any, data: any) => cb(data)
    ipcRenderer.on('tests:progress', handler)
    return () => ipcRenderer.removeListener('tests:progress', handler)
  },
  saveTestPlan: (projectPath, testPlan) => ipcRenderer.invoke('testplan:save', projectPath, testPlan),
  loadTestPlan: (projectPath) => ipcRenderer.invoke('testplan:load', projectPath),

  // Settings
  getSettings: () => ipcRenderer.invoke('settings:get'),
  saveSettings: (settings) => ipcRenderer.invoke('settings:save', settings),

  // Models
  fetchModels: () => ipcRenderer.invoke('models:fetch')
}

if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld('api', api)
  } catch (error) {
    console.error(error)
  }
} else {
  // @ts-ignore
  window.api = api
}
