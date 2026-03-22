import 'reflect-metadata'
import type { OptionConfig, OptionMeta, ParamMeta, CommandMeta } from './types.js'
import {
  getOptions, setOptions,
  getParams, setParams,
  setCommandMeta,
  getParamTypes,
} from './metadata.js'

/** Legacy: `propertyKey`; ES2023+ decorators: `context` object */
type DecoratorContextOrPropertyKey = string | symbol | undefined | object

function asLegacyPropertyKey(contextOrKey: DecoratorContextOrPropertyKey): string | symbol | undefined {
  if (contextOrKey === undefined) return undefined
  if (typeof contextOrKey === 'string' || typeof contextOrKey === 'symbol') return contextOrKey
  return undefined
}

function normalizeParamTarget(target: object, propertyKey: string | symbol | undefined): object {
  // For constructor parameter decorators, TS passes the constructor function as `target`
  // and `propertyKey` is `undefined`. Our help renderer reads metadata from `prototype`,
  // so we normalize to `target.prototype` when available.
  if (propertyKey === undefined && typeof target === 'function') {
    const proto = (target as unknown as { prototype?: object }).prototype
    if (proto) return proto
  }
  return target
}

function patchExistingHelp(target: object, parameterIndex: number, text: string): void {
  const options = getOptions(target)
  const opt = options.find(o => o.parameterIndex === parameterIndex)
  if (opt) opt.help = text

  const params = getParams(target)
  const param = params.find(p => p.parameterIndex === parameterIndex)
  if (param) param.help = text
}

function patchExistingRequired(target: object, parameterIndex: number, required: boolean): void {
  const options = getOptions(target)
  const opt = options.find(o => o.parameterIndex === parameterIndex)
  if (opt) opt.required = required

  const params = getParams(target)
  const param = params.find(p => p.parameterIndex === parameterIndex)
  if (param) param.required = required
}

// Pending help text per class target, keyed by parameterIndex
const pendingHelp = new WeakMap<object, Map<number, string>>()
// Pending required flags per class target, keyed by parameterIndex
const pendingRequired = new WeakMap<object, Set<number>>()

function getPendingHelp(target: object, index: number): string | undefined {
  return pendingHelp.get(target)?.get(index)
}

function setPendingHelp(target: object, index: number, text: string): void {
  if (!pendingHelp.has(target)) pendingHelp.set(target, new Map())
  pendingHelp.get(target)!.set(index, text)
}

function isPendingRequired(target: object, index: number): boolean {
  return pendingRequired.get(target)?.has(index) ?? false
}

function setPendingRequired(target: object, index: number): void {
  if (!pendingRequired.has(target)) pendingRequired.set(target, new Set())
  pendingRequired.get(target)!.add(index)
}

function resolveType(target: object, index: number): 'string' | 'boolean' | 'number' {
  const types = getParamTypes(target)
  const t = types[index]
  if (t === Boolean) return 'boolean'
  if (t === Number) return 'number'
  return 'string'
}

// Class decorator: @Help('text') or parameter decorator: @Help('text')
export function Help(text: string, meta?: Pick<CommandMeta, 'example'>) {
  return function (target: object, contextOrPropertyKey?: DecoratorContextOrPropertyKey, parameterIndex?: number) {
    if (typeof parameterIndex === 'number') {
      // Parameter decorator
      const normalizedTarget = normalizeParamTarget(target, asLegacyPropertyKey(contextOrPropertyKey))
      setPendingHelp(normalizedTarget, parameterIndex, text)
      // Decorator evaluation order for parameters is bottom-up; Option/Param may run before Help.
      // Patch already-created metadata entries as well.
      patchExistingHelp(normalizedTarget, parameterIndex, text)
    } else {
      // Class decorator
      const commandMeta: CommandMeta = { help: text, ...meta }
      setCommandMeta(target as object, commandMeta)
    }
  }
}

// Parameter decorator: @Option('long') or @Option('long', { short: 'o' })
export function Option(long: string, config?: OptionConfig) {
  return function (target: object, contextOrPropertyKey: DecoratorContextOrPropertyKey, parameterIndex: number) {
    const legacyKey = asLegacyPropertyKey(contextOrPropertyKey)
    const normalizedTarget = normalizeParamTarget(target, legacyKey)
    const options = getOptions(normalizedTarget)
    const help = getPendingHelp(normalizedTarget, parameterIndex)
    const required = isPendingRequired(normalizedTarget, parameterIndex)
    // `design:paramtypes` for constructor params is emitted on the constructor function, not prototype.
    const typeSource = legacyKey === undefined && typeof target === 'function' ? target : normalizedTarget
    const type = resolveType(typeSource, parameterIndex)

    const meta: OptionMeta = {
      parameterIndex,
      long,
      short: config?.short,
      help,
      required,
      type,
      choices: config?.choices?.length ? [...config.choices] : undefined,
    }

    options.push(meta)
    setOptions(normalizedTarget, options)
  }
}

// Parameter decorator: @Param('name')
export function Param(name: string) {
  return function (target: object, contextOrPropertyKey: DecoratorContextOrPropertyKey, parameterIndex: number) {
    const normalizedTarget = normalizeParamTarget(target, asLegacyPropertyKey(contextOrPropertyKey))
    const params = getParams(normalizedTarget)
    const help = getPendingHelp(normalizedTarget, parameterIndex)
    const required = isPendingRequired(normalizedTarget, parameterIndex)

    const meta: ParamMeta = {
      parameterIndex,
      name,
      help,
      required,
    }

    params.push(meta)
    setParams(normalizedTarget, params)
  }
}

// Parameter decorator: @Required
export function Required(target: object, contextOrPropertyKey: DecoratorContextOrPropertyKey, parameterIndex: number): void {
  const normalizedTarget = normalizeParamTarget(target, asLegacyPropertyKey(contextOrPropertyKey))
  setPendingRequired(normalizedTarget, parameterIndex)
  // Same order issue as Help: patch already-created entries.
  patchExistingRequired(normalizedTarget, parameterIndex, true)
}
