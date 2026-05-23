import { describe, expect, it } from 'vitest';
import { parseArgv, parseCommandArgv } from './parser.js';
import type { OptionMeta } from '../core/types.js';

const stringOpt = (long: string, short?: string): OptionMeta => ({
    parameterIndex: 0,
    long,
    short,
    required: false,
    type: 'string',
});

const boolOpt = (long: string, short?: string): OptionMeta => ({
    parameterIndex: 0,
    long,
    short,
    required: false,
    type: 'boolean',
});

describe('parseArgv', () => {
    it('первый позиционный — имя команды, остальные — positionals', () => {
        expect(parseArgv(['hello', 'a', 'b'])).toEqual({
            command: 'hello',
            options: {},
            positionals: ['a', 'b'],
            help: false,
        });
    });

    it('--help и -h дают help: true', () => {
        expect(parseArgv(['x', '--help']).help).toBe(true);
        expect(parseArgv(['x', '-h']).help).toBe(true);
    });

    it('boolean-опции из метаданных и алиасы short', () => {
        const metas = [boolOpt('loud', 'l')];
        expect(parseArgv(['cmd', '--loud'], metas).options).toMatchObject({
            loud: true,
        });
        expect(parseArgv(['cmd', '-l'], metas).options).toMatchObject({
            loud: true,
        });
    });

    it('string-опция с long и short', () => {
        const metas = [stringOpt('name', 'n')];
        expect(parseArgv(['cmd', '--name=Alice'], metas).options).toMatchObject(
            { name: 'Alice' },
        );
        expect(parseArgv(['cmd', '-n', 'Bob'], metas).options).toMatchObject({
            name: 'Bob',
        });
    });

    it('boolean-negation для флагов из метаданных', () => {
        const metas = [boolOpt('verbose', 'v')];
        expect(parseArgv(['cmd', '--no-verbose'], metas).options).toMatchObject(
            { verbose: false },
        );
    });

    it('без команды: command undefined', () => {
        expect(parseArgv(['--help']).command).toBeUndefined();
    });
});

describe('parseCommandArgv', () => {
    it('не отделяет первый токен как имя команды — всё позиционное остаётся', () => {
        const metas = [stringOpt('name', 'n')];
        const parsed = parseCommandArgv(['Alice', 'extra', '--name=x'], metas);
        expect(parsed.options).toMatchObject({ name: 'x' });
        expect(parsed.positionals).toEqual(['Alice', 'extra']);
        expect(parsed.help).toBe(false);
    });

    it('help без съедания command', () => {
        expect(parseCommandArgv(['sub', '--help']).help).toBe(true);
        expect(parseCommandArgv(['sub', '--help']).positionals).toEqual([
            'sub',
        ]);
    });
});
