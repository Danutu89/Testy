import { tool } from 'ai'
import { z } from 'zod'
import type { Page } from 'playwright'

export function createBrowserTools(page: Page) {
  return {
    navigateTo: tool({
      description: 'Navigate to a URL. Use absolute URLs or paths relative to the base URL.',
      parameters: z.object({
        url: z.string().describe('URL or path to navigate to')
      }),
      execute: async ({ url }) => {
        try {
          await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 15000 })
          return { success: true, url: page.url(), title: await page.title() }
        } catch (e) {
          return { success: false, error: String(e) }
        }
      }
    }),

    clickElement: tool({
      description: 'Click an element by CSS selector, text content, role, or test ID.',
      parameters: z.object({
        selector: z.string().describe('CSS selector, text("..."), role("..."), or testid("...")'),
        selectorType: z.enum(['css', 'text', 'role', 'testid', 'label']).default('css')
      }),
      execute: async ({ selector, selectorType }) => {
        try {
          let locator
          switch (selectorType) {
            case 'text':
              locator = page.getByText(selector)
              break
            case 'role':
              locator = page.getByRole(selector as any)
              break
            case 'testid':
              locator = page.getByTestId(selector)
              break
            case 'label':
              locator = page.getByLabel(selector)
              break
            default:
              locator = page.locator(selector)
          }
          await locator.click({ timeout: 5000 })
          return { success: true, clicked: selector }
        } catch (e) {
          return { success: false, error: String(e) }
        }
      }
    }),

    fillInput: tool({
      description: 'Fill a form input field with a value.',
      parameters: z.object({
        selector: z.string().describe('CSS selector or label of the input'),
        value: z.string().describe('Value to type into the input'),
        selectorType: z.enum(['css', 'label', 'placeholder', 'testid']).default('css')
      }),
      execute: async ({ selector, value, selectorType }) => {
        try {
          let locator
          switch (selectorType) {
            case 'label':
              locator = page.getByLabel(selector)
              break
            case 'placeholder':
              locator = page.getByPlaceholder(selector)
              break
            case 'testid':
              locator = page.getByTestId(selector)
              break
            default:
              locator = page.locator(selector)
          }
          await locator.fill(value, { timeout: 5000 })
          return { success: true, filled: selector, value }
        } catch (e) {
          return { success: false, error: String(e) }
        }
      }
    }),

    selectOption: tool({
      description: 'Select an option from a dropdown/select element.',
      parameters: z.object({
        selector: z.string().describe('CSS selector of the select element'),
        value: z.string().describe('Option value or label to select')
      }),
      execute: async ({ selector, value }) => {
        try {
          await page.locator(selector).selectOption(value, { timeout: 5000 })
          return { success: true, selected: value }
        } catch (e) {
          return { success: false, error: String(e) }
        }
      }
    }),

    assertVisible: tool({
      description: 'Assert that an element is visible on the page.',
      parameters: z.object({
        selector: z.string().describe('CSS selector or text to check'),
        selectorType: z.enum(['css', 'text', 'role', 'testid']).default('css')
      }),
      execute: async ({ selector, selectorType }) => {
        try {
          let locator
          switch (selectorType) {
            case 'text':
              locator = page.getByText(selector)
              break
            case 'role':
              locator = page.getByRole(selector as any)
              break
            case 'testid':
              locator = page.getByTestId(selector)
              break
            default:
              locator = page.locator(selector)
          }
          const visible = await locator.isVisible()
          return { success: visible, visible, selector }
        } catch (e) {
          return { success: false, visible: false, error: String(e) }
        }
      }
    }),

    assertText: tool({
      description: 'Assert that an element contains specific text.',
      parameters: z.object({
        selector: z.string().describe('CSS selector of the element'),
        expectedText: z.string().describe('Text that should be present'),
        exact: z.boolean().default(false).describe('Whether to match exact text')
      }),
      execute: async ({ selector, expectedText, exact }) => {
        try {
          const locator = page.locator(selector)
          const text = await locator.textContent({ timeout: 5000 })
          const matches = exact ? text === expectedText : text?.includes(expectedText) ?? false
          return { success: matches, actualText: text, expectedText }
        } catch (e) {
          return { success: false, error: String(e) }
        }
      }
    }),

    assertUrl: tool({
      description: 'Assert the current URL matches a pattern.',
      parameters: z.object({
        expectedUrl: z.string().describe('Expected URL or URL pattern (substring match)')
      }),
      execute: async ({ expectedUrl }) => {
        const currentUrl = page.url()
        const matches = currentUrl.includes(expectedUrl)
        return { success: matches, currentUrl, expectedUrl }
      }
    }),

    takeScreenshot: tool({
      description: 'Take a screenshot of the page or a specific element.',
      parameters: z.object({
        selector: z.string().optional().describe('CSS selector to screenshot (omit for full page)'),
        fullPage: z.boolean().default(false)
      }),
      execute: async ({ selector, fullPage }) => {
        try {
          let buffer: Buffer
          if (selector) {
            buffer = await page.locator(selector).screenshot({ timeout: 5000 })
          } else {
            buffer = await page.screenshot({ fullPage })
          }
          const base64 = buffer.toString('base64')
          return { success: true, screenshot: base64, size: buffer.length }
        } catch (e) {
          return { success: false, error: String(e) }
        }
      }
    }),

    getPageContent: tool({
      description: 'Get the current page content (simplified DOM) for understanding the page structure.',
      parameters: z.object({
        selector: z.string().optional().describe('CSS selector to scope content (omit for full page)')
      }),
      execute: async ({ selector }) => {
        try {
          const el = selector ? page.locator(selector) : page.locator('body')
          const html = await el.innerHTML({ timeout: 5000 })
          // Truncate to avoid massive context
          const truncated = html.length > 10000 ? html.slice(0, 10000) + '... (truncated)' : html
          return { success: true, content: truncated, url: page.url() }
        } catch (e) {
          return { success: false, error: String(e) }
        }
      }
    }),

    waitForElement: tool({
      description: 'Wait for an element to reach a specific state.',
      parameters: z.object({
        selector: z.string().describe('CSS selector of the element'),
        state: z.enum(['visible', 'hidden', 'attached', 'detached']).default('visible'),
        timeout: z.number().default(10000).describe('Timeout in milliseconds')
      }),
      execute: async ({ selector, state, timeout }) => {
        try {
          await page.locator(selector).waitFor({ state, timeout })
          return { success: true, selector, state }
        } catch (e) {
          return { success: false, error: String(e) }
        }
      }
    }),

    pressKey: tool({
      description: 'Press a keyboard key (Enter, Tab, Escape, etc.).',
      parameters: z.object({
        key: z.string().describe('Key to press (Enter, Tab, Escape, ArrowDown, etc.)')
      }),
      execute: async ({ key }) => {
        try {
          await page.keyboard.press(key)
          return { success: true, key }
        } catch (e) {
          return { success: false, error: String(e) }
        }
      }
    })
  }
}

export type BrowserTools = ReturnType<typeof createBrowserTools>
