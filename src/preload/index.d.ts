import type { BrowserAutoAPI } from './types'

declare global {
  interface Window {
    api: BrowserAutoAPI
  }
}
