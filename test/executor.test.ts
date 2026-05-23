import { beforeEach, describe, expect, it } from 'vitest';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
    execute,
    getCommandOptionMetas,
    getCommandParamMetas,
} from '../src/runner/executor.js';

const commandsDir = resolve(
    dirname(fileURLToPath(import.meta.url)),
    'fixtures/commands',
);

function cmd(name: string): string {
    return join(commandsDir, name);
}

declare global {
    var __buhOkRun: boolean | undefined;
    var __buhTransformResult: { opt: string; pos?: string } | undefined;
}

beforeEach(() => {
    globalThis.__buhOkRun = false;
    globalThis.__buhTransformResult = undefined;
});

describe('execute', () => {
    it('загружает класс по умолчанию и вызывает run', async () => {
        await execute({
            commandPath: cmd('ok.ts'),
            options: {},
            positionals: [],
        });
        expect(globalThis.__buhOkRun).toBe(true);
    });

    it('без default экспорта — ошибка', async () => {
        await expect(
            execute({
                commandPath: cmd('no-default.ts'),
                options: {},
                positionals: [],
            }),
        ).rejects.toThrow(/must export a default class/);
    });

    it('default не функция — ошибка', async () => {
        await expect(
            execute({
                commandPath: cmd('invalid-default.ts'),
                options: {},
                positionals: [],
            }),
        ).rejects.toThrow(/must export a default class/);
    });

    it('обязательная опция отсутствует', async () => {
        await expect(
            execute({
                commandPath: cmd('required-option.ts'),
                options: {},
                positionals: [],
            }),
        ).rejects.toThrow('Required option --id is missing');
    });

    it('обязательная опция передана — успех', async () => {
        await expect(
            execute({
                commandPath: cmd('required-option.ts'),
                options: { id: 'x' },
                positionals: [],
            }),
        ).resolves.toBeUndefined();
    });

    it('обязательный параметр отсутствует', async () => {
        await expect(
            execute({
                commandPath: cmd('required-param.ts'),
                options: {},
                positionals: [],
            }),
        ).rejects.toThrow('Required parameter <slot> is missing');
    });

    it('обязательный параметр передан — успех', async () => {
        await expect(
            execute({
                commandPath: cmd('required-param.ts'),
                options: {},
                positionals: ['s1'],
            }),
        ).resolves.toBeUndefined();
    });

    it('значение вне choices', async () => {
        await expect(
            execute({
                commandPath: cmd('choices-invalid.ts'),
                options: { mode: 'z' },
                positionals: [],
            }),
        ).rejects.toThrow('Invalid value for --mode: "z". Allowed: a, b');
    });

    it('transform для опции и параметра', async () => {
        await execute({
            commandPath: cmd('transforms.ts'),
            options: { name: 'abc' },
            positionals: ['x'],
        });
        expect(globalThis.__buhTransformResult).toEqual({
            opt: 'ABC',
            pos: 'x!',
        });
    });
});

describe('getCommandOptionMetas / getCommandParamMetas', () => {
    it('возвращают метаданные из фикстуры transforms', async () => {
        const path = cmd('transforms.ts');
        const opts = await getCommandOptionMetas(path);
        const params = await getCommandParamMetas(path);

        expect(opts.map(o => o.long)).toEqual(['name']);
        expect(opts[0].transform?.('a')).toBe('A');

        expect(params.map(p => p.name)).toEqual(['pos']);
        expect(params[0].transform?.('y')).toBe('y!');
    });

    it('пустой массив без default класса', async () => {
        expect(await getCommandOptionMetas(cmd('no-default.ts'))).toEqual([]);
        expect(await getCommandParamMetas(cmd('no-default.ts'))).toEqual([]);
    });
});
