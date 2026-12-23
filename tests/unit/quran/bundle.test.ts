import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import path from 'node:path'
import { describe, it, expect } from 'vitest'

// The dataset is 3.6 MB. If any client component can reach it, phones download
// it. This walks the real import graph from every 'use client' file.

const ROOT = path.resolve(__dirname, '../../..')
const DATASET = path.join(ROOT, 'lib/quran/data/surahs.json')
const EXT = ['', '.ts', '.tsx', '/index.ts', '/index.tsx']

function files(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const full = path.join(dir, e.name)
    return e.isDirectory() ? files(full) : /\.tsx?$/.test(e.name) ? [full] : []
  })
}

function resolveImport(from: string, spec: string): string | null {
  const base = spec.startsWith('@/')
    ? path.join(ROOT, spec.slice(2))
    : spec.startsWith('.')
      ? path.resolve(path.dirname(from), spec)
      : null
  if (!base) return null
  return EXT.map((x) => base + x).find((p) => existsSync(p) && statSync(p).isFile()) ?? null
}

const directive = (src: string) => src.match(/^\s*(?:(?:\/\/[^\n]*|\/\*[\s\S]*?\*\/)\s*)*['"](use client|use server)['"]/)?.[1]

function importsOf(file: string): string[] {
  if (!/\.tsx?$/.test(file)) return []
  const src = readFileSync(file, 'utf8')
  // Server actions are called over the network, never bundled for the client.
  if (directive(src) === 'use server') return []
  return [...src.matchAll(/(?:import|export)\s+(?!type\b)(?:[^'"]*?\sfrom\s+)?['"]([^'"]+)['"]|import\(\s*['"]([^'"]+)['"]\s*\)/g)]
    .map((m) => resolveImport(file, m[1] ?? m[2] ?? ''))
    .filter((p): p is string => p !== null)
}

/** The import chain from `start` to the dataset, or null. */
function chainToDataset(start: string): string[] | null {
  const cameFrom = new Map<string, string | null>([[start, null]])
  const queue = [start]
  for (let file = queue.shift(); file; file = queue.shift()) {
    if (file === DATASET) {
      const chain: string[] = []
      for (let at: string | null = file; at; at = cameFrom.get(at) ?? null) chain.unshift(path.relative(ROOT, at))
      return chain
    }
    for (const next of importsOf(file)) {
      if (!cameFrom.has(next)) {
        cameFrom.set(next, file)
        queue.push(next)
      }
    }
  }
  return null
}

describe('client bundle', () => {
  it('can find the dataset from a server file (so the check works)', () => {
    expect(chainToDataset(path.join(ROOT, 'lib/quran/resolve-lesson.ts'))).not.toBeNull()
  })

  it('no client component reaches surahs.json', () => {
    const clients = [...files(path.join(ROOT, 'app')), ...files(path.join(ROOT, 'components'))].filter(
      (f) => directive(readFileSync(f, 'utf8')) === 'use client',
    )
    const quran = clients.filter((f) => f.includes('quran'))
    expect(quran.length).toBeGreaterThanOrEqual(9)
    for (const f of clients) expect(chainToDataset(f), path.relative(ROOT, f)).toBeNull()
  }, 60_000)
})
