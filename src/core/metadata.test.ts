import { describe, expect, it } from 'vitest';
import 'reflect-metadata';
import {
    getCommandMeta,
    getOptions,
    getParams,
    getParamTypes,
    setCommandMeta,
    setOptions,
    setParams,
} from './metadata.js';
import type { OptionMeta, ParamMeta } from './types.js';

describe('metadata', () => {
    it('на пустом объекте getOptions/getParams — [], getCommandMeta — {}', () => {
        const t = {};
        expect(getOptions(t)).toEqual([]);
        expect(getParams(t)).toEqual([]);
        expect(getCommandMeta(t)).toEqual({});
        expect(getParamTypes(t)).toEqual([]);
    });

    it('setOptions / setParams / setCommandMeta читаются через get*', () => {
        const target = {};
        const opts: OptionMeta[] = [
            {
                parameterIndex: 0,
                long: 'foo',
                required: true,
                type: 'string',
            },
        ];
        const params: ParamMeta[] = [
            { parameterIndex: 1, name: 'bar', required: false },
        ];
        setOptions(target, opts);
        setParams(target, params);
        setCommandMeta(target, { help: 'h', example: 'e' });

        expect(getOptions(target)).toEqual(opts);
        expect(getParams(target)).toEqual(params);
        expect(getCommandMeta(target)).toEqual({ help: 'h', example: 'e' });
    });
});
