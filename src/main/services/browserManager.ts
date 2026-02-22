import { chromium, type Browser, type Page, type BrowserContext } from 'playwright'

let browser: Browser | null = null
let context: BrowserContext | null = null

export async function launchBrowser(headless = false): Promise<Browser> {
  if (browser?.isConnected()) return browser

  browser = await chromium.launch({
    headless,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  })

  browser.on('disconnected', () => {
    browser = null
    context = null
  })

  return browser
}

export async function createPage(baseUrl: string): Promise<Page> {
  if (!browser?.isConnected()) {
    throw new Error('Browser not launched. Call launchBrowser() first.')
  }

  context = await browser.newContext({
    viewport: { width: 1280, height: 720 },
    baseURL: baseUrl
  })

  const page = await context.newPage()
  return page
}

export async function closeBrowser(): Promise<void> {
  if (context) {
    await context.close().catch(() => {})
    context = null
  }
  if (browser) {
    await browser.close().catch(() => {})
    browser = null
  }
}

export function isBrowserRunning(): boolean {
  return browser?.isConnected() ?? false
}
