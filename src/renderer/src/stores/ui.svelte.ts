export type ViewName = 'dashboard' | 'analysis' | 'testplan' | 'runner' | 'settings'

export const ui = $state<{
  currentView: ViewName
  loading: boolean
  toast: { message: string; type: 'info' | 'error' | 'success' } | null
}>({
  currentView: 'dashboard',
  loading: false,
  toast: null
})

export function navigate(view: ViewName): void {
  ui.currentView = view
}

export function showToast(message: string, type: 'info' | 'error' | 'success' = 'info'): void {
  ui.toast = { message, type }
  setTimeout(() => {
    ui.toast = null
  }, 4000)
}
