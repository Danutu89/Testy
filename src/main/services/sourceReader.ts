import { readdir, readFile, stat } from 'fs/promises'
import { join, relative, extname, basename } from 'path'

const ALLOWED_EXTENSIONS = new Set([
  '.ts', '.tsx', '.js', '.jsx', '.svelte', '.vue', '.html', '.css'
])

const ALLOWED_JSON_FILES = new Set(['package.json', 'tsconfig.json'])

const SKIP_DIRS = new Set([
  'node_modules', '.git', 'dist', 'build', '.next', '.svelte-kit',
  '__pycache__', '.nuxt', '.output', 'coverage', '.cache', '.turbo',
  'vendor', 'third_party', 'third-party', 'public', 'static', 'assets',
  '.expo', '.vscode', '.idea', 'out', 'tmp', 'temp', '.parcel-cache',
  '.vercel', '.netlify', '.firebase', 'android', 'ios', '.gradle',
  'Pods', 'test-results', 'playwright-report', '.docker', 'docker',
  '.husky', '.yarn', '.pnp', 'storybook-static', 'docs', '.docusaurus',
  'e2e', '__tests__', '__mocks__', '__snapshots__', 'cypress',
  'target', 'bin', 'obj', 'Debug', 'Release', 'cmake-build-debug'
])

const SKIP_FILES = new Set([
  'package-lock.json', 'yarn.lock', 'pnpm-lock.yaml', 'bun.lockb',
  '.DS_Store', 'thumbs.db', '.env', '.env.local', '.env.production',
  '.gitignore', '.eslintrc.js', '.eslintrc.cjs', '.prettierrc',
  'prettier.config.js', 'jest.config.js', 'jest.config.ts',
  'vitest.config.ts', 'vitest.config.js', 'tailwind.config.js',
  'tailwind.config.ts', 'postcss.config.js', 'postcss.config.cjs',
  'vite.config.ts', 'vite.config.js', 'webpack.config.js',
  'rollup.config.js', 'babel.config.js', '.babelrc',
  'next.config.js', 'next.config.mjs', 'nuxt.config.ts',
  'svelte.config.js', 'astro.config.mjs'
])

const MAX_TOTAL_SIZE = 500 * 1024 // 500KB
const MAX_FILE_SIZE = 50 * 1024 // 50KB per file

export interface SourceFile {
  path: string
  content: string
}

interface FileCandidate {
  fullPath: string
  relativePath: string
  size: number
}

async function discoverFiles(
  dirPath: string,
  rootPath: string,
  candidates: FileCandidate[]
): Promise<void> {
  let entries
  try {
    entries = await readdir(dirPath, { withFileTypes: true })
  } catch {
    return
  }

  for (const entry of entries) {
    const fullPath = join(dirPath, entry.name)

    if (entry.isDirectory()) {
      if (SKIP_DIRS.has(entry.name)) continue
      if (entry.name.startsWith('.')) continue
      await discoverFiles(fullPath, rootPath, candidates)
    } else if (entry.isFile()) {
      if (SKIP_FILES.has(entry.name)) continue
      if (entry.name.endsWith('.min.js') || entry.name.endsWith('.min.css')) continue
      if (entry.name.endsWith('.map')) continue
      if (entry.name.endsWith('.d.ts') || entry.name.endsWith('.d.mts')) continue
      if (entry.name.endsWith('.bundle.js') || entry.name.endsWith('.chunk.js')) continue

      const ext = extname(entry.name)
      const isAllowedExt = ALLOWED_EXTENSIONS.has(ext)
      const isAllowedJson = ext === '.json' && ALLOWED_JSON_FILES.has(entry.name)

      if (!isAllowedExt && !isAllowedJson) continue

      try {
        const fileStat = await stat(fullPath)
        if (fileStat.size > MAX_FILE_SIZE) continue

        candidates.push({
          fullPath,
          relativePath: relative(rootPath, fullPath),
          size: fileStat.size
        })
      } catch {
        // Skip files we can't stat
      }
    }
  }
}

function prioritizeCandidates(candidates: FileCandidate[]): FileCandidate[] {
  const priority = (f: FileCandidate): number => {
    const p = f.relativePath.toLowerCase()
    if (p === 'package.json') return 0
    const inSrc = p.startsWith('src/') || p.startsWith('app/') || p.startsWith('pages/') || p.startsWith('lib/')
    if (inSrc && (p.includes('index') || p.includes('main') || p.includes('app'))) return 1
    if (inSrc && (p.includes('route') || p.includes('page') || p.includes('layout'))) return 2
    if (inSrc && p.includes('component')) return 3
    if (inSrc && (p.includes('api') || p.includes('server'))) return 4
    if (inSrc) return 5
    if (!p.includes('/') && (p.includes('index') || p.includes('main') || p.includes('app'))) return 6
    if (p.includes('route') || p.includes('page')) return 7
    if (p.includes('component')) return 8
    if (p.endsWith('.html')) return 10
    if (p.endsWith('.css')) return 11
    return 9
  }
  return candidates.sort((a, b) => priority(a) - priority(b))
}

export async function readProjectSource(folderPath: string): Promise<SourceFile[]> {
  // Phase 1: Discover all eligible file paths and sizes
  const candidates: FileCandidate[] = []
  await discoverFiles(folderPath, folderPath, candidates)

  // Phase 2: Prioritize — source code first, HTML/CSS last
  const sorted = prioritizeCandidates(candidates)

  // Phase 3: Read content up to the budget, highest priority first
  const files: SourceFile[] = []
  let totalSize = 0

  for (const candidate of sorted) {
    if (totalSize >= MAX_TOTAL_SIZE) break
    if (totalSize + candidate.size > MAX_TOTAL_SIZE) continue

    try {
      const content = await readFile(candidate.fullPath, 'utf-8')
      files.push({ path: candidate.relativePath, content })
      totalSize += candidate.size
    } catch {
      // Skip files we can't read
    }
  }

  return files
}

export function detectFramework(files: SourceFile[]): string {
  const pkgJson = files.find(f => f.path === 'package.json')
  if (!pkgJson) return 'unknown'

  try {
    const pkg = JSON.parse(pkgJson.content)
    const allDeps = { ...pkg.dependencies, ...pkg.devDependencies }

    if (allDeps['next']) return 'Next.js'
    if (allDeps['nuxt'] || allDeps['nuxt3']) return 'Nuxt'
    if (allDeps['@sveltejs/kit']) return 'SvelteKit'
    if (allDeps['svelte']) return 'Svelte'
    if (allDeps['vue']) return 'Vue'
    if (allDeps['react']) return 'React'
    if (allDeps['angular']) return 'Angular'
    if (allDeps['express']) return 'Express'
    if (allDeps['fastify']) return 'Fastify'
    return 'unknown'
  } catch {
    return 'unknown'
  }
}
