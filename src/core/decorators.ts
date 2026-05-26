import 'reflect-metadata';
import type {
    OptionBooleanConfig,
    OptionMeta,
    OptionStringConfig,
    ParamConfig,
    ParamMeta,
    ParamValueTransform,
    CommandMeta,
} from './types.js';
import {
    getOptions,
    setOptions,
    getParams,
    setParams,
    setCommandMeta,
} from './metadata.js';
import { assertValidOption } from './optionValidation.js';

/** Legacy: `propertyKey`; ES2023+ decorators: `context` object */
type DecoratorContextOrPropertyKey = string | symbol | undefined | object;

function asLegacyPropertyKey(
    contextOrKey: DecoratorContextOrPropertyKey,
): string | symbol | undefined {
    if (contextOrKey === undefined) return undefined;
    if (typeof contextOrKey === 'string' || typeof contextOrKey === 'symbol')
        return contextOrKey;
    return undefined;
}

function normalizeParamTarget(
    target: object,
    propertyKey: string | symbol | undefined,
): object {
    // For constructor parameter decorators, TS passes the constructor function as `target`
    // and `propertyKey` is `undefined`. Our help renderer reads metadata from `prototype`,
    // so we normalize to `target.prototype` when available.
    if (propertyKey === undefined && typeof target === 'function') {
        const proto = (target as unknown as { prototype?: object }).prototype;
        if (proto) return proto;
    }
    return target;
}

function patchExistingHelp(
    target: object,
    parameterIndex: number,
    text: string,
    example?: string,
): void {
    const options = getOptions(target);
    const opt = options.find(o => o.parameterIndex === parameterIndex);
    if (opt) {
        opt.help = text;
        opt.example = example;
    }

    const params = getParams(target);
    const param = params.find(p => p.parameterIndex === parameterIndex);
    if (param) {
        param.help = text;
        param.example = example;
    }
}

function patchExistingRequired(
    target: object,
    parameterIndex: number,
    required: boolean,
): void {
    const options = getOptions(target);
    const opt = options.find(o => o.parameterIndex === parameterIndex);
    if (opt) opt.required = required;

    const params = getParams(target);
    const param = params.find(p => p.parameterIndex === parameterIndex);
    if (param) param.required = required;
}

type PendingParamHelp = { text: string; example?: string };

// Ожидающий текст и пример для параметра конструктора, по parameterIndex
const pendingHelp = new WeakMap<object, Map<number, PendingParamHelp>>();
// Pending required flags per class target, keyed by parameterIndex
const pendingRequired = new WeakMap<object, Set<number>>();

function getPendingHelp(
    target: object,
    index: number,
): PendingParamHelp | undefined {
    return pendingHelp.get(target)?.get(index);
}

function setPendingHelp(
    target: object,
    index: number,
    text: string,
    example?: string,
): void {
    if (!pendingHelp.has(target)) pendingHelp.set(target, new Map());
    pendingHelp.get(target)!.set(index, { text, example });
}

function isPendingRequired(target: object, index: number): boolean {
    return pendingRequired.get(target)?.has(index) ?? false;
}

function setPendingRequired(target: object, index: number): void {
    if (!pendingRequired.has(target)) pendingRequired.set(target, new Set());
    pendingRequired.get(target)!.add(index);
}

function registerOption(
    long: string,
    target: object,
    contextOrPropertyKey: DecoratorContextOrPropertyKey,
    parameterIndex: number,
    spec: {
        type: 'string' | 'boolean';
        short?: string;
        choices?: readonly string[];
        transform?: ParamValueTransform;
    },
): void {
    const legacyKey = asLegacyPropertyKey(contextOrPropertyKey);
    const normalizedTarget = normalizeParamTarget(target, legacyKey);
    const options = getOptions(normalizedTarget);
    const pending = getPendingHelp(normalizedTarget, parameterIndex);
    const required = isPendingRequired(normalizedTarget, parameterIndex);

    const meta: OptionMeta = {
        parameterIndex,
        long,
        short: spec.short,
        help: pending?.text,
        example: pending?.example,
        required,
        type: spec.type,
        choices:
            spec.type === 'string' && spec.choices?.length
                ? [...spec.choices]
                : undefined,
        transform: spec.type === 'string' ? spec.transform : undefined,
    };

    assertValidOption(options, { long, short: spec.short });
    options.push(meta);
    setOptions(normalizedTarget, options);
}

// Class decorator: @Help('text') or parameter decorator: @Help('text')
export function Help(text: string, meta?: Pick<CommandMeta, 'example'>) {
    return function (
        target: object,
        contextOrPropertyKey?: DecoratorContextOrPropertyKey,
        parameterIndex?: number,
    ) {
        if (typeof parameterIndex === 'number') {
            // Parameter decorator
            const normalizedTarget = normalizeParamTarget(
                target,
                asLegacyPropertyKey(contextOrPropertyKey),
            );
            const example = meta?.example;
            setPendingHelp(normalizedTarget, parameterIndex, text, example);
            // Parameter decorator order is bottom-up; OptionString/OptionBoolean/Param may run before Help.
            // Patch already-created metadata entries as well.
            patchExistingHelp(normalizedTarget, parameterIndex, text, example);
        } else {
            // Class decorator
            const commandMeta: CommandMeta = { help: text, ...meta };
            setCommandMeta(target as object, commandMeta);
        }
    };
}

// Parameter decorator: string option (`choices`, `transform` allowed)
export function OptionString(long: string, config?: OptionStringConfig) {
    return function (
        target: object,
        contextOrPropertyKey: DecoratorContextOrPropertyKey,
        parameterIndex: number,
    ) {
        registerOption(long, target, contextOrPropertyKey, parameterIndex, {
            type: 'string',
            short: config?.short,
            choices: config?.choices,
            transform: config?.transform,
        });
    };
}

// Parameter decorator: boolean flag
export function OptionBoolean(long: string, config?: OptionBooleanConfig) {
    return function (
        target: object,
        contextOrPropertyKey: DecoratorContextOrPropertyKey,
        parameterIndex: number,
    ) {
        registerOption(long, target, contextOrPropertyKey, parameterIndex, {
            type: 'boolean',
            short: config?.short,
        });
    };
}

// Parameter decorator: @Param('name') or @Param('name', { transform })
export function Param(name: string, config?: ParamConfig) {
    return function (
        target: object,
        contextOrPropertyKey: DecoratorContextOrPropertyKey,
        parameterIndex: number,
    ) {
        const normalizedTarget = normalizeParamTarget(
            target,
            asLegacyPropertyKey(contextOrPropertyKey),
        );
        const params = getParams(normalizedTarget);
        const pending = getPendingHelp(normalizedTarget, parameterIndex);
        const required = isPendingRequired(normalizedTarget, parameterIndex);

        const meta: ParamMeta = {
            parameterIndex,
            name,
            help: pending?.text,
            example: pending?.example,
            required,
            transform: config?.transform,
        };

        params.push(meta);
        setParams(normalizedTarget, params);
    };
}

// Parameter decorator: @Required
export function Required(
    target: object,
    contextOrPropertyKey: DecoratorContextOrPropertyKey,
    parameterIndex: number,
): void {
    const normalizedTarget = normalizeParamTarget(
        target,
        asLegacyPropertyKey(contextOrPropertyKey),
    );
    setPendingRequired(normalizedTarget, parameterIndex);
    // Same order issue as Help: patch already-created entries.
    patchExistingRequired(normalizedTarget, parameterIndex, true);
}
