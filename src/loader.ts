// Minimal ESM loader hook: transforms user .ts files with experimentalDecorators enabled

import { transform } from 'esbuild';
import type { Message } from 'esbuild';
import { readFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { existsSync } from 'node:fs';
import { join, dirname } from 'node:path';

const TS_EXT = /\.(ts|mts|cts)$/;

/** Node `resolve` hook result; `shortCircuit` is supported at runtime (types vary by @types/node version). */
type ResolveHookResult = {
    url: string;
    format?: string;
    shortCircuit?: boolean;
};

/** Node `load` hook result; `shortCircuit` is supported at runtime. */
type LoadHookResult = {
    source: string;
    format: string;
    shortCircuit?: boolean;
};

export async function resolve(
    specifier: string,
    context: { parentURL?: string },
    nextResolve: (
        specifier: string,
        context: object,
    ) => Promise<ResolveHookResult>,
): Promise<ResolveHookResult> {
    // Remap .js imports to .ts when the .ts file exists
    if (specifier.endsWith('.js') && context.parentURL) {
        const parentPath = fileURLToPath(context.parentURL);
        const tsPath = join(
            dirname(parentPath),
            specifier.replace(/\.js$/, '.ts'),
        );
        if (existsSync(tsPath)) {
            return { url: pathToFileURL(tsPath).href, shortCircuit: true };
        }
    }
    return nextResolve(specifier, context);
}

export async function load(
    url: string,
    context: { format?: string },
    nextLoad: (
        url: string,
        context: object,
    ) => Promise<{ source?: string | Uint8Array; format: string }>,
): Promise<LoadHookResult> {
    if (!TS_EXT.test(url)) {
        const out = await nextLoad(url, context);
        // Built-in / wasm / other hooks: default loader may return no `source` (undefined or null).
        if (out.source == null) {
            return out as LoadHookResult;
        }
        const source =
            typeof out.source === 'string'
                ? out.source
                : Buffer.from(out.source).toString('utf8');
        return { source, format: out.format };
    }

    const filePath = fileURLToPath(url);
    const source = await readFile(filePath, 'utf8');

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
    });

    if (result.warnings.length > 0) {
        for (const w of result.warnings as Message[]) {
            process.stderr.write(`[buh loader] warning: ${w.text}\n`);
        }
    }

    return { format: 'module', source: result.code, shortCircuit: true };
}
