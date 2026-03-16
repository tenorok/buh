import 'reflect-metadata'
import type { OptionConfig, OptionMeta, ParamMeta, CommandMeta } from './types.js'
import {
  getOptions, setOptions,
  getParams, setParams,
  setCommandMeta,
  getParamTypes,
} from './metadata.js'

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
  return function (target: object, _propertyKey?: string | symbol, parameterIndex?: number) {
    if (typeof parameterIndex === 'number') {
      // Parameter decorator
      setPendingHelp(target as object, parameterIndex, text)
    } else {
      // Class decorator
      const commandMeta: CommandMeta = { help: text, ...meta }
      setCommandMeta(target as object, commandMeta)
    }
  }
}

// Parameter decorator: @Option('long') or @Option('long', { short: 'o' })
export function Option(long: string, config?: OptionConfig) {
  return function (target: object, _propertyKey: string | symbol | undefined, parameterIndex: number) {
    const options = getOptions(target)
    const help = getPendingHelp(target, parameterIndex)
    const required = isPendingRequired(target, parameterIndex)
    const type = resolveType(target, parameterIndex)

    const meta: OptionMeta = {
      parameterIndex,
      long,
      short: config?.short,
      help,
      required,
      type,
    }

    options.push(meta)
    setOptions(target, options)
  }
}

// Parameter decorator: @Param('name')
export function Param(name: string) {
  return function (target: object, _propertyKey: string | symbol | undefined, parameterIndex: number) {
    const params = getParams(target)
    const help = getPendingHelp(target, parameterIndex)
    const required = isPendingRequired(target, parameterIndex)

    const meta: ParamMeta = {
      parameterIndex,
      name,
      help,
      required,
    }

    params.push(meta)
    setParams(target, params)
  }
}

// Parameter decorator: @Required
export function Required(target: object, _propertyKey: string | symbol | undefined, parameterIndex: number): void {
  setPendingRequired(target, parameterIndex)
}
