import { describe, expect, it } from 'vitest';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { scanCommands } from '../src/discovery/scanner.js';

const fixtureRoot = join(
    dirname(fileURLToPath(import.meta.url)),
    'fixtures/scanner',
);

describe('scanCommands', () => {
    it('имена команд, вложенность и приоритет db.ts над db/index.ts', async () => {
        const registry = await scanCommands(fixtureRoot);

        expect(registry.get('hello')).toBe(resolve(fixtureRoot, 'hello.ts'));
        expect(registry.get('db:migrate')).toBe(
            resolve(fixtureRoot, 'db/migrate.ts'),
        );
        expect(registry.get('db')).toBe(resolve(fixtureRoot, 'db.ts'));

        expect(registry.has('index')).toBe(false);
        expect([...registry.keys()]).toEqual(
            expect.arrayContaining(['hello', 'db:migrate', 'db']),
        );
        expect(registry.size).toBe(3);
    });
});
