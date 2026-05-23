import { describe, expect, it } from 'vitest';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadConfig } from '../src/discovery/config.js';

const fixtures = join(
    dirname(fileURLToPath(import.meta.url)),
    'fixtures/config',
);

describe('loadConfig', () => {
    it('без Buhfile — путь команд по умолчанию', async () => {
        const cwd = join(fixtures, 'empty');
        const cfg = await loadConfig(cwd);
        expect(cfg.commandsPath).toBe(resolve(cwd, './.buh/commands'));
    });

    it('Buhfile.js переопределяет commandsPath', async () => {
        const cwd = join(fixtures, 'custom-js');
        const cfg = await loadConfig(cwd);
        expect(cfg.commandsPath).toBe(resolve(cwd, './custom'));
    });
});
