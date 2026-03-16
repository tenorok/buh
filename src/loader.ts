// Minimal ESM loader hook: transforms user .ts files with experimentalDecorators enabled

import { transform } from 'esbuild'
import type { Message } from 'esbuild'
import { readFile } from 'node:fs/promises'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { existsSync } from 'node:fs'
import { join, dirname } from 'node:path'

const TS_EXT = /\.(ts|mts|cts)$/

export async function resolve(
  specifier: string,
  context: { parentURL?: string },
  nextResolve: (specifier: string, context: object) => Promise<{ url: string; format?: string }>,
): Promise<{ url: string; format?: string }> {
  // Remap .js imports to .ts when the .ts file exists
  if (specifier.endsWith('.js') && context.parentURL) {
    const parentPath = fileURLToPath(context.parentURL)
    const tsPath = join(dirname(parentPath), specifier.replace(/\.js$/, '.ts'))
    if (existsSync(tsPath)) {
      return { url: pathToFileURL(tsPath).href, shortCircuit: true }
    }
  }
  return nextResolve(specifier, context)
}

export async function load(
  url: string,
  context: { format?: string },
  nextLoad: (url: string, context: object) => Promise<{ source?: string | Uint8Array; format: string }>,
): Promise<{ source: string; format: string }> {
  if (!TS_EXT.test(url)) {
    return nextLoad(url, context)
  }

  const filePath = fileURLToPath(url)
  const source = await readFile(filePath, 'utf8')

  const result = await transform(source, {
    loader: 'ts',
    target: 'node22',
    format: 'esm',
    sourcefile: filePath,
    tsconfigRaw: {
      compilerOptions: {
        experimentalDecorators: true,
        target: 'ES2022',
        module: 'ES2020',
        useDefineForClassFields: false,
      },
    },
  })

  if (result.warnings.length > 0) {
    for (const w of result.warnings as Message[]) {
      process.stderr.write(`[buh loader] warning: ${w.text}\n`)
    }
  }

  return { format: 'module', source: result.code, shortCircuit: true }
}
