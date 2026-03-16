export interface OptionConfig {
  short?: string
}

export interface OptionMeta {
  parameterIndex: number
  long: string
  short?: string
  help?: string
  required: boolean
  type: 'string' | 'boolean' | 'number'
}

export interface ParamMeta {
  parameterIndex: number
  name: string
  help?: string
  required: boolean
}

export interface CommandMeta {
  help?: string
  example?: string
}
