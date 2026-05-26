import yargsParser from 'yargs-parser';
import {
    getReservedCliFlag,
    reservedCliAliases,
    reservedCliLongs,
} from '../core/reservedCliFlags.js';
import type { OptionMeta } from '../core/types.js';

export interface ParsedArgs {
    command: string | undefined;
    options: Record<string, unknown>;
    positionals: string[];
    help: boolean;
}

/** Everything after the subcommand name, e.g. `['Artem','Kurbatov','--loud']` — no leading "command" token. */
export interface ParsedCommandArgs {
    options: Record<string, unknown>;
    positionals: string[];
    help: boolean;
}

interface ParsedYargsArgs {
    options: Record<string, unknown>;
    positionals: string[];
    help: boolean;
}

function buildOptionAliases(
    optionMetas: OptionMeta[],
): Record<string, string[]> {
    const aliases: Record<string, string[]> = {};
    for (const meta of optionMetas) {
        if (meta.short) {
            aliases[meta.long] = [meta.short];
        }
    }
    return aliases;
}

function parseWithYargs(
    argv: string[],
    optionMetas: OptionMeta[],
): ParsedYargsArgs {
    const booleanOptions = optionMetas
        .filter(m => m.type === 'boolean')
        .flatMap(m => (m.short ? [m.long, m.short] : [m.long]));

    const aliases = buildOptionAliases(optionMetas);

    const parsed = yargsParser(argv, {
        boolean: [...reservedCliLongs(), ...booleanOptions],
        alias: { ...reservedCliAliases(), ...aliases },
        configuration: {
            'boolean-negation': true,
            'camel-case-expansion': false,
        },
    });

    const helpFlag = getReservedCliFlag('help');
    const { _, [helpFlag.long]: help, ...rest } = parsed;
    const positionals = (_ as string[]).map(String);

    return {
        options: rest as Record<string, unknown>,
        positionals,
        help: Boolean(help),
    };
}

export function parseArgv(
    argv: string[],
    optionMetas: OptionMeta[] = [],
): ParsedArgs {
    const parsed = parseWithYargs(argv, optionMetas);

    // First positional is the command name
    const command = parsed.positionals[0];
    const remainingPositionals = parsed.positionals.slice(1);

    return {
        command,
        options: parsed.options,
        positionals: remainingPositionals,
        help: parsed.help,
    };
}

/**
 * Parse argv after the command name was already consumed (see `cli.ts`).
 * Unlike `parseArgv`, every non-flag token stays a positional for the command.
 */
export function parseCommandArgv(
    argv: string[],
    optionMetas: OptionMeta[] = [],
): ParsedCommandArgs {
    const parsed = parseWithYargs(argv, optionMetas);

    return {
        options: parsed.options,
        positionals: parsed.positionals,
        help: parsed.help,
    };
}
