/** Applied after validation, before the value is passed to the constructor. */
export type ParamValueTransform = (value: string) => string;

/** String CLI option: value is parsed as a string; supports `choices` and `transform`. */
export interface OptionStringConfig extends OptionBooleanConfig {
    /** Allowed values (string form). CLI input is compared after `String(value)`. */
    choices?: readonly string[];
    transform?: ParamValueTransform;
}

/** Boolean flag: value is `true` / `false` from the parser, not a string. */
export interface OptionBooleanConfig {
    short?: string;
}

export interface ParamConfig {
    transform?: ParamValueTransform;
}

export interface OptionMeta {
    parameterIndex: number;
    long: string;
    short?: string;
    help?: string;
    /** Пример значения для `--help` (из `@Help(..., { example })`). */
    example?: string;
    required: boolean;
    type: 'string' | 'boolean' | 'number';
    /** Copy of `choices` from config, if any */
    choices?: string[];
    transform?: ParamValueTransform;
}

export interface ParamMeta {
    parameterIndex: number;
    name: string;
    help?: string;
    /** Пример значения для `--help` (из `@Help(..., { example })`). */
    example?: string;
    required: boolean;
    transform?: ParamValueTransform;
}

export interface CommandMeta {
    help?: string;
    example?: string;
}
