import 'reflect-metadata';
import type { OptionMeta, ParamMeta, CommandMeta } from '../core/types.js';
import { getOptions, getParams, getCommandMeta } from '../core/metadata.js';
import type { CommandRegistry } from '../discovery/scanner.js';

type BuhConstructor = new (...args: unknown[]) => object;

export function renderGlobalHelp(
    registry: CommandRegistry,
    commandDescriptions: Map<string, string>,
): string {
    const lines: string[] = ['Usage: buh <command> [options]', '', 'Commands:'];

    const maxLen = Math.max(...[...registry.keys()].map(k => k.length), 0);

    for (const [name] of registry) {
        const desc = commandDescriptions.get(name) ?? '';
        lines.push(`  ${name.padEnd(maxLen + 2)}${desc}`);
    }

    lines.push('');
    lines.push('Run `buh <command> --help` for details.');

    return lines.join('\n');
}

export function renderCommandHelp(
    commandName: string,
    CommandClass: BuhConstructor,
): string {
    const proto = CommandClass.prototype as object;
    const meta: CommandMeta = getCommandMeta(CommandClass as object);
    const options: OptionMeta[] = getOptions(proto);
    const params: ParamMeta[] = getParams(proto);

    const lines: string[] = [];

    if (meta.help) {
        lines.push(meta.help);
        lines.push('');
    }

    if (options.length > 0) {
        lines.push('Options:');
        for (const opt of options) {
            const flag = opt.short
                ? `--${opt.long}, -${opt.short}`
                : `--${opt.long}`;
            const req = opt.required ? ' (required)' : '';
            const choiceHint = opt.choices?.length
                ? ` [${opt.choices.join('|')}]`
                : '';
            const exampleHint = opt.example ? ` [e.g. ${opt.example}]` : '';
            let desc: string;
            if (opt.help) {
                desc = `  ${opt.help}${exampleHint}${choiceHint}${req}`;
            } else if (choiceHint || exampleHint) {
                desc = `  ${`${exampleHint}${choiceHint}`.trim()}${req}`;
            } else {
                // Без @Help и без choices — не дублировать пробел из req перед «(required)»
                desc = req ? `  ${req.trim()}` : '';
            }
            lines.push(`  ${flag.padEnd(22)}${desc}`);
        }
        lines.push('');
    }

    if (params.length > 0) {
        lines.push('Parameters:');
        for (const param of params) {
            const req = param.required ? ' (required)' : '';
            const exampleHint = param.example ? ` [e.g. ${param.example}]` : '';
            let desc: string;
            if (param.help) {
                desc = `  ${param.help}${exampleHint}${req}`;
            } else if (exampleHint) {
                desc = `  ${exampleHint.trim()}${req}`;
            } else {
                desc = `  ${req.trim()}`;
            }
            const paramLabel = `<${param.name}>`;
            lines.push(`  ${paramLabel.padEnd(22)}${desc}`);
        }
        lines.push('');
    }

    if (meta.example) {
        lines.push('Example:');
        lines.push(`  ${meta.example}`);
    }

    return lines.join('\n').trimEnd();
}

export async function getCommandDescription(
    commandPath: string,
): Promise<string> {
    const mod = (await import(commandPath)) as { default?: BuhConstructor };
    if (!mod.default) return '';
    const meta: CommandMeta = getCommandMeta(mod.default as object);
    return meta.help ?? '';
}
