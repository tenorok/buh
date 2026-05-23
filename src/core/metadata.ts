import type { OptionMeta, ParamMeta, CommandMeta } from './types.js';

// Use global symbols so metadata is shared across bundles (CLI + library + user commands)
export const OPTIONS_KEY = Symbol.for('buh:options');
export const PARAMS_KEY = Symbol.for('buh:params');
export const COMMAND_KEY = Symbol.for('buh:command');

export function getOptions(target: object): OptionMeta[] {
    return Reflect.getOwnMetadata(OPTIONS_KEY, target) ?? [];
}

export function setOptions(target: object, options: OptionMeta[]): void {
    Reflect.defineMetadata(OPTIONS_KEY, options, target);
}

export function getParams(target: object): ParamMeta[] {
    return Reflect.getOwnMetadata(PARAMS_KEY, target) ?? [];
}

export function setParams(target: object, params: ParamMeta[]): void {
    Reflect.defineMetadata(PARAMS_KEY, params, target);
}

export function getCommandMeta(target: object): CommandMeta {
    return Reflect.getOwnMetadata(COMMAND_KEY, target) ?? {};
}

export function setCommandMeta(target: object, meta: CommandMeta): void {
    Reflect.defineMetadata(COMMAND_KEY, meta, target);
}

export function getParamTypes(target: object): unknown[] {
    return Reflect.getOwnMetadata('design:paramtypes', target) ?? [];
}
