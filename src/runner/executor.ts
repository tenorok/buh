import 'reflect-metadata';
import type { Buh } from '../core/Buh.js';
import { getOptions, getParams } from '../core/metadata.js';
import type { OptionMeta, ParamMeta } from '../core/types.js';

export interface ExecutorInput {
    commandPath: string;
    options: Record<string, unknown>;
    positionals: string[];
}

type BuhConstructor = new (...args: unknown[]) => Buh;

function assertOptionChoice(meta: OptionMeta, value: unknown): void {
    if (!meta.choices?.length || value === undefined) return;
    const s = String(value);
    if (!meta.choices.includes(s)) {
        throw new Error(
            `Invalid value for --${meta.long}: "${s}". Allowed: ${meta.choices.join(', ')}`,
        );
    }
}

function applyOptionTransform(meta: OptionMeta, value: unknown): unknown {
    if (!meta.transform) return value;
    return meta.transform(String(value));
}

function applyParamTransform(meta: ParamMeta, value: string): unknown {
    if (!meta.transform) return value;
    return meta.transform(value);
}

export async function execute(input: ExecutorInput): Promise<void> {
    const mod = (await import(input.commandPath)) as {
        default?: BuhConstructor;
    };

    if (!mod.default || typeof mod.default !== 'function') {
        throw new Error(
            `Command file must export a default class: ${input.commandPath}`,
        );
    }

    const CommandClass = mod.default;

    // Metadata for options/params is stored on the prototype (including constructor parameter decorators).
    const proto = CommandClass.prototype as unknown as object;
    const optionMetas: OptionMeta[] = getOptions(proto);
    const paramMetas: ParamMeta[] = getParams(proto);

    // Validate required options
    for (const meta of optionMetas) {
        if (meta.required && input.options[meta.long] === undefined) {
            throw new Error(`Required option --${meta.long} is missing`);
        }
    }

    // Validate required params
    const sortedParamsForValidation = [...paramMetas].sort(
        (a, b) => a.parameterIndex - b.parameterIndex,
    );
    for (let i = 0; i < sortedParamsForValidation.length; i++) {
        const meta = sortedParamsForValidation[i];
        const value = input.positionals[i];
        if (meta.required && value === undefined) {
            throw new Error(`Required parameter <${meta.name}> is missing`);
        }
    }

    // Build constructor arguments array indexed by parameterIndex
    const maxIndex = Math.max(
        ...optionMetas.map(m => m.parameterIndex),
        ...paramMetas.map(m => m.parameterIndex),
        -1,
    );

    const args: unknown[] = new Array(maxIndex + 1).fill(undefined);

    // Fill options
    for (const meta of optionMetas) {
        const value =
            input.options[meta.long] ?? input.options[meta.short ?? ''];
        if (value !== undefined) {
            assertOptionChoice(meta, value);
            args[meta.parameterIndex] = applyOptionTransform(meta, value);
        }
        // If undefined, TS default value kicks in
    }

    // Fill positional params in order
    const sortedParams = [...paramMetas].sort(
        (a, b) => a.parameterIndex - b.parameterIndex,
    );
    for (let i = 0; i < sortedParams.length; i++) {
        const meta = sortedParams[i];
        const value = input.positionals[i];
        if (value !== undefined) {
            args[meta.parameterIndex] = applyParamTransform(meta, value);
        }
    }

    const instance = new CommandClass(...args);
    await instance.run();
}

export function getCommandOptionMetas(
    commandPath: string,
): Promise<OptionMeta[]> {
    return import(commandPath).then((mod: { default?: BuhConstructor }) => {
        if (!mod.default) return [];
        return getOptions(mod.default.prototype as unknown as object);
    });
}

export function getCommandParamMetas(
    commandPath: string,
): Promise<ParamMeta[]> {
    return import(commandPath).then((mod: { default?: BuhConstructor }) => {
        if (!mod.default) return [];
        return getParams(mod.default.prototype as unknown as object);
    });
}
