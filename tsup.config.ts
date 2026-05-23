import { defineConfig } from 'tsup';

export default defineConfig([
    {
        entry: { cli: 'src/cli.ts' },
        format: ['esm'],
        clean: true,
        banner: { js: '#!/usr/bin/env node' },
        esbuildOptions(options) {
            options.platform = 'node';
        },
    },
    {
        // loader.ts must be a separate file (referenced via register())
        // esbuild cannot be bundled into ESM (uses CJS require internally)
        entry: { loader: 'src/loader.ts' },
        format: ['esm'],
        external: ['esbuild'],
        esbuildOptions(options) {
            options.platform = 'node';
        },
    },
    {
        entry: { index: 'src/index.ts' },
        format: ['esm'],
        dts: true,
        esbuildOptions(options) {
            options.platform = 'node';
        },
    },
]);
