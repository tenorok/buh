import yargsParser from 'yargs-parser';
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

export function parseArgv(
    argv: string[],
    optionMetas: OptionMeta[] = [],
): ParsedArgs {
    const booleanOptions = optionMetas
        .filter(m => m.type === 'boolean')
        .flatMap(m => (m.short ? [m.long, m.short] : [m.long]));

    const aliases: Record<string, string[]> = {};
    for (const meta of optionMetas) {
        if (meta.short) {
            aliases[meta.long] = [meta.short];
        }
    }

    const parsed = yargsParser(argv, {
        boolean: ['help', ...booleanOptions],
        alias: { help: ['h'], ...aliases },
        configuration: {
            'boolean-negation': true,
            'camel-case-expansion': false,
        },
    });

    const { _, help, ...rest } = parsed;
    const positionals = (_ as string[]).map(String);

    // First positional is the command name
    const command = positionals[0];
    const remainingPositionals = positionals.slice(1);

    return {
        command,
        options: rest as Record<string, unknown>,
        positionals: remainingPositionals,
        help: Boolean(help),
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
    const booleanOptions = optionMetas
        .filter(m => m.type === 'boolean')
        .flatMap(m => (m.short ? [m.long, m.short] : [m.long]));

    const aliases: Record<string, string[]> = {};
    for (const meta of optionMetas) {
        if (meta.short) {
            aliases[meta.long] = [meta.short];
        }
    }

    const parsed = yargsParser(argv, {
        boolean: ['help', ...booleanOptions],
        alias: { help: ['h'], ...aliases },
        configuration: {
            'boolean-negation': true,
            'camel-case-expansion': false,
        },
    });

    const { _, help, ...rest } = parsed;
    const positionals = (_ as string[]).map(String);

    return {
        options: rest as Record<string, unknown>,
        positionals,
        help: Boolean(help),
    };
}
