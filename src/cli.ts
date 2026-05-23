import { register } from 'node:module';
import { pathToFileURL } from 'node:url';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Register our loader BEFORE any other imports
register(join(__dirname, 'loader.js'), pathToFileURL(__dirname + '/'));

import 'reflect-metadata';
import { loadConfig } from './discovery/config.js';
import { scanCommands } from './discovery/scanner.js';
import { parseArgv, parseCommandArgv } from './runner/parser.js';
import { execute, getCommandOptionMetas } from './runner/executor.js';
import {
    renderGlobalHelp,
    renderCommandHelp,
    getCommandDescription,
} from './runner/help.js';

async function main(): Promise<void> {
    const cwd = process.cwd();
    const config = await loadConfig(cwd);
    const registry = await scanCommands(config.commandsPath);

    const argv = process.argv.slice(2);

    // Quick pre-parse to find command name (without metadata)
    const preParsed = parseArgv(argv);
    const commandName = preParsed.command;

    // Global help: buh or buh --help (no command)
    if (!commandName) {
        const descriptions = new Map<string, string>();
        for (const [name, path] of registry) {
            descriptions.set(name, await getCommandDescription(path));
        }
        console.log(renderGlobalHelp(registry, descriptions));
        return;
    }

    const commandPath = registry.get(commandName);

    if (!commandPath) {
        const available = [...registry.keys()].join(', ') || '(none)';
        console.error(`Unknown command: ${commandName}`);
        console.error(`Available commands: ${available}`);
        console.error(`Run 'buh --help' to see all commands.`);
        process.exit(1);
    }

    // Load option metadata for accurate boolean parsing
    const optionMetas = await getCommandOptionMetas(commandPath);

    // Re-parse with full metadata
    const parsed = parseCommandArgv(argv.slice(1), optionMetas);

    // Command-level help: buh <command> --help
    if (parsed.help) {
        const mod = (await import(commandPath)) as {
            default?: new (...args: unknown[]) => object;
        };
        if (mod.default) {
            console.log(renderCommandHelp(commandName, mod.default));
        }
        return;
    }

    try {
        await execute({
            commandPath,
            options: parsed.options,
            positionals: parsed.positionals,
        });
    } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        console.error(`Error: ${message}`);
        process.exit(1);
    }
}

main().catch(err => {
    console.error(err instanceof Error ? err.message : String(err));
    process.exit(1);
});
