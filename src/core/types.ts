export interface OptionConfig {
  short?: string
  /** Allowed values (string form). CLI input is compared after `String(value)`. */
  choices?: readonly string[]
}

export interface OptionMeta {
  parameterIndex: number
  long: string
  short?: string
  help?: string
  required: boolean
  type: 'string' | 'boolean' | 'number'
  /** Copy of `choices` from config, if any */
  choices?: string[]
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
