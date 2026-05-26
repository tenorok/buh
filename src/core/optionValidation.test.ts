import { describe, expect, it } from 'vitest';
import type { OptionMeta } from './types.js';
import { assertValidOption } from './optionValidation.js';

function opt(long: string, short?: string, parameterIndex = 0): OptionMeta {
    return {
        parameterIndex,
        long,
        short,
        required: false,
        type: 'string',
    };
}

describe('assertValidOption', () => {
    it('не бросает для пустого existing и обычной опции', () => {
        expect(() =>
            assertValidOption([], { long: 'name', short: 'n' }),
        ).not.toThrow();
    });

    it('не бросает для разных long и short', () => {
        const existing = [opt('message', 'm', 0)];
        expect(() =>
            assertValidOption(existing, { long: 'mode', short: 'o' }),
        ).not.toThrow();
    });

    it('не бросает если у кандидата нет short при занятом short у existing', () => {
        const existing = [opt('message', 'm', 0)];
        expect(() =>
            assertValidOption(existing, { long: 'mode' }),
        ).not.toThrow();
    });

    it('бросает для зарезервированного --help', () => {
        expect(() => assertValidOption([], { long: 'help' })).toThrow(
            'Option --help is reserved',
        );
    });

    it('бросает для зарезервированного -h', () => {
        expect(() =>
            assertValidOption([], { long: 'host', short: 'h' }),
        ).toThrow('Short flag -h is reserved');
    });

    it('бросает при дубликате --long', () => {
        const existing = [opt('name', 'n', 0)];
        expect(() =>
            assertValidOption(existing, { long: 'name', short: 'x' }),
        ).toThrow('Duplicate option --name');
    });

    it('бросает при дубликате -short', () => {
        const existing = [opt('message', 'm', 0)];
        expect(() =>
            assertValidOption(existing, { long: 'mode', short: 'm' }),
        ).toThrow('Duplicate short flag -m (already used by --message)');
    });
});
