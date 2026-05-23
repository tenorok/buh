import { describe, expect, it } from 'vitest';
import 'reflect-metadata';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import {
    renderGlobalHelp,
    renderCommandHelp,
    getCommandDescription,
} from './help.js';
import {
    Help,
    OptionBoolean,
    OptionString,
    Param,
    Required,
} from '../core/decorators.js';
import { Buh } from '../core/Buh.js';

const _fixturesDir = join(
    dirname(fileURLToPath(import.meta.url)),
    '../../test/fixtures/commands',
);

function describedFixturePath(): string {
    return join(_fixturesDir, 'described.ts');
}

describe('renderGlobalHelp', () => {
    it('usage, список команд с выравниванием и подсказка', () => {
        const registry = new Map<string, string>([
            ['a', '/p/a.ts'],
            ['longname', '/p/b.ts'],
        ]);
        const descriptions = new Map<string, string>([
            ['a', 'первая'],
            ['longname', 'вторая'],
        ]);
        const out = renderGlobalHelp(registry, descriptions);
        expect(out).toBe(
            [
                'Usage: buh <command> [options]',
                '',
                'Commands:',
                '  a         первая',
                '  longname  вторая',
                '',
                'Run `buh <command> --help` for details.',
            ].join('\n'),
        );
    });
});

describe('renderCommandHelp', () => {
    it('блоки Options, Parameters, required, choices, example и trimEnd', () => {
        @Help('Делает полезное', { example: 'buh demo --out=./x file.txt' })
        class Demo extends Buh {
            constructor(
                @Help('Путь', { example: './x' })
                @OptionString('out', {
                    short: 'o',
                    choices: ['a', 'b'] as const,
                })
                _out = 'a',
                @Required @OptionString('id') _id = '',
                @Help('Громко')
                @OptionBoolean('loud', { short: 'l' })
                _l = false,
                @Help('Файл', { example: 'notes.txt' })
                @Param('file')
                _f?: string,
                @Required @Param('slot') @Help('Слот') _s?: string,
            ) {
                super();
            }
            async run() {}
        }

        const text = renderCommandHelp(
            'demo',
            Demo as new (...args: unknown[]) => object,
        );
        // Порядок строк совпадает с порядком метаданных: декораторы параметров конструктора применяются снизу вверх.
        expect(text).toBe(
            [
                'Делает полезное',
                '',
                'Options:',
                '  --loud, -l              Громко',
                '  --id                    (required)',
                '  --out, -o               Путь [e.g. ./x] [a|b]',
                '',
                'Parameters:',
                '  <slot>                  Слот (required)',
                '  <file>                  Файл [e.g. notes.txt]',
                '',
                'Example:',
                '  buh demo --out=./x file.txt',
            ].join('\n'),
        );
    });
});

describe('getCommandDescription', () => {
    it('загружает модуль и возвращает help класса', async () => {
        const path = describedFixturePath();
        await expect(getCommandDescription(path)).resolves.toBe(
            'Краткое описание для списка команд',
        );
    });
});
