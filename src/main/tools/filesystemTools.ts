import { tool } from 'ai'
import { z } from 'zod'
import { readdir, readFile as fsReadFile, stat } from 'fs/promises'
import { join, resolve, relative } from 'path'

const SKIP_DIRS = new Set([
  'node_modules', '.git', 'dist', 'build', '.next', '.svelte-kit',
  '__pycache__', '.nuxt', '.output', 'coverage', '.cache', '.turbo',
  'vendor', 'third_party', 'third-party', '.expo', '.vscode', '.idea',
  '.parcel-cache', '.vercel', '.netlify', '.gradle', 'Pods', '.docker',
  '.husky', '.yarn', '.pnp', 'storybook-static', '.docusaurus',
  'target', 'cmake-build-debug'
])

const MAX_FILE_SIZE = 100 * 1024

function ensureWithinRoot(rootPath: string, requestedPath: string): string {
  const resolved = resolve(rootPath, requestedPath)
  if (!resolved.startsWith(rootPath + '/') && resolved !== rootPath) {
    throw new Error('Path is outside project directory')
  }
  return resolved
}

export function createFilesystemTools(projectRoot: string) {
  const root = resolve(projectRoot)

  return {
    listDirectory: tool({
      description:
        'List files and directories at the given path relative to project root. Returns names with their type (file or directory). Use this to explore the project structure.',
      parameters: z.object({
        path: z
          .string()
          .default('.')
          .describe('Directory path relative to project root')
      }),
      execute: async ({ path }) => {
        const fullPath = ensureWithinRoot(root, path)
        const entries = await readdir(fullPath, { withFileTypes: true })
        const items = entries
          .filter((e) => {
            if (e.isDirectory() && (SKIP_DIRS.has(e.name) || e.name.startsWith('.')))
              return false
            if (e.name === '.DS_Store' || e.name === 'thumbs.db') return false
            return true
          })
          .map((e) => ({
            name: e.name,
            type: e.isDirectory() ? ('directory' as const) : ('file' as const)
          }))
        return { path, items }
      }
    }),

    readFile: tool({
      description:
        'Read the contents of a file. Path is relative to project root. Use this to examine source code, configs, and other text files.',
      parameters: z.object({
        path: z.string().describe('File path relative to project root')
      }),
      execute: async ({ path }) => {
        const fullPath = ensureWithinRoot(root, path)
        const fileStat = await stat(fullPath)
        if (fileStat.size > MAX_FILE_SIZE) {
          return {
            path,
            error: `File too large (${Math.round(fileStat.size / 1024)}KB). Skipping.`,
            content: null
          }
        }
        const content = await fsReadFile(fullPath, 'utf-8')
        return { path, content, size: fileStat.size }
      }
    }),

    findFiles: tool({
      description:
        'Recursively find files matching criteria. Returns file paths relative to project root. Useful for locating files by extension or name.',
      parameters: z.object({
        directory: z
          .string()
          .default('.')
          .describe('Starting directory relative to project root'),
        extension: z
          .string()
          .optional()
          .describe('File extension to filter by (e.g. ".ts", ".svelte")'),
        nameContains: z
          .string()
          .optional()
          .describe('Filter files whose name contains this string (case-insensitive)')
      }),
      execute: async ({ directory, extension, nameContains }) => {
        const fullPath = ensureWithinRoot(root, directory)
        const results: string[] = []

        async function walk(dir: string) {
          if (results.length >= 100) return
          const entries = await readdir(dir, { withFileTypes: true }).catch(() => [])
          for (const entry of entries) {
            if (results.length >= 100) break
            const entryPath = join(dir, entry.name)
            if (entry.isDirectory()) {
              if (SKIP_DIRS.has(entry.name) || entry.name.startsWith('.')) continue
              await walk(entryPath)
            } else if (entry.isFile()) {
              let matches = true
              if (extension && !entry.name.endsWith(extension)) matches = false
              if (
                nameContains &&
                !entry.name.toLowerCase().includes(nameContains.toLowerCase())
              )
                matches = false
              if (matches) results.push(relative(root, entryPath))
            }
          }
        }

        await walk(fullPath)
        return { files: results, total: results.length }
      }
    }),

    searchContent: tool({
      description:
        'Search for a text pattern across project files. Returns matching file paths, line numbers, and snippets. Useful for finding where functions, components, or patterns are used.',
      parameters: z.object({
        pattern: z.string().describe('Text or regex pattern to search for'),
        directory: z
          .string()
          .default('.')
          .describe('Directory to search in (relative to project root)'),
        extensions: z
          .array(z.string())
          .optional()
          .describe('File extensions to limit the search (e.g. [".ts", ".tsx"])')
      }),
      execute: async ({ pattern, directory, extensions }) => {
        const fullPath = ensureWithinRoot(root, directory)
        const regex = new RegExp(pattern, 'gi')
        const matches: Array<{ file: string; line: number; text: string }> = []

        async function walk(dir: string) {
          if (matches.length >= 50) return
          const entries = await readdir(dir, { withFileTypes: true }).catch(() => [])
          for (const entry of entries) {
            if (matches.length >= 50) break
            const entryPath = join(dir, entry.name)
            if (entry.isDirectory()) {
              if (SKIP_DIRS.has(entry.name) || entry.name.startsWith('.')) continue
              await walk(entryPath)
            } else if (entry.isFile()) {
              if (extensions && !extensions.some((ext) => entry.name.endsWith(ext))) continue
              try {
                const fileStat = await stat(entryPath)
                if (fileStat.size > MAX_FILE_SIZE) continue
                const content = await fsReadFile(entryPath, 'utf-8')
                const lines = content.split('\n')
                for (let i = 0; i < lines.length && matches.length < 50; i++) {
                  if (regex.test(lines[i])) {
                    matches.push({
                      file: relative(root, entryPath),
                      line: i + 1,
                      text: lines[i].trim().substring(0, 200)
                    })
                  }
                  regex.lastIndex = 0
                }
              } catch {
                /* skip unreadable files */
              }
            }
          }
        }

        await walk(fullPath)
        return { pattern, matches, total: matches.length }
      }
    })
  }
}
