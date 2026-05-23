import { readdir } from 'node:fs/promises';
import { join, basename, extname, sep } from 'node:path';

// Map from command name (e.g. 'db:migrate') to absolute file path
export type CommandRegistry = Map<string, string>;

async function walk(
    dir: string,
    baseDir: string,
    registry: CommandRegistry,
): Promise<void> {
    let entries;
    try {
        entries = await readdir(dir, { withFileTypes: true });
    } catch {
        return;
    }

    for (const entry of entries) {
        const fullPath = join(dir, entry.name);

        if (entry.isDirectory()) {
            await walk(fullPath, baseDir, registry);
            // Check for index.ts inside this directory → command name = dir name
            const indexPath = join(fullPath, 'index.ts');
            const dirRelative = fullPath.slice(baseDir.length + 1);
            const dirCommandName = dirRelative.split(sep).join(':');
            // index.ts handled when we recurse into the dir, so skip here
            // (it will be picked up as 'index' which gets renamed below)
        } else if (entry.isFile() && extname(entry.name) === '.ts') {
            const relative = fullPath.slice(baseDir.length + 1);
            const withoutExt = relative.slice(0, -'.ts'.length);
            const parts = withoutExt.split(sep);
            const lastName = parts[parts.length - 1];

            if (lastName === 'index') {
                // commands/db/index.ts → 'db'
                parts.pop();
                if (parts.length === 0) continue; // skip root index.ts
            }

            const commandName = parts.join(':');
            // db.ts takes priority over db/index.ts — register only if not yet set
            if (!registry.has(commandName)) {
                registry.set(commandName, fullPath);
            }
        }
    }
}

export async function scanCommands(
    commandsDir: string,
): Promise<CommandRegistry> {
    const registry: CommandRegistry = new Map();
    await walk(commandsDir, commandsDir, registry);
    // Re-scan to give flat files priority over index files
    // (walk adds index.ts as the command, flat file may overwrite — handled by registration order)
    // Actually we need two passes: first flat files, then index files
    return resolvePriority(commandsDir);
}

async function resolvePriority(commandsDir: string): Promise<CommandRegistry> {
    const flatFiles: CommandRegistry = new Map();
    const indexFiles: CommandRegistry = new Map();

    await collectFiles(commandsDir, commandsDir, flatFiles, indexFiles);

    // Flat files take priority
    const result: CommandRegistry = new Map(indexFiles);
    for (const [name, path] of flatFiles) {
        result.set(name, path);
    }
    return result;
}

async function collectFiles(
    dir: string,
    baseDir: string,
    flatFiles: CommandRegistry,
    indexFiles: CommandRegistry,
): Promise<void> {
    let entries;
    try {
        entries = await readdir(dir, { withFileTypes: true });
    } catch {
        return;
    }

    for (const entry of entries) {
        const fullPath = join(dir, entry.name);

        if (entry.isDirectory()) {
            await collectFiles(fullPath, baseDir, flatFiles, indexFiles);
        } else if (entry.isFile() && extname(entry.name) === '.ts') {
            const relative = fullPath.slice(baseDir.length + 1);
            const withoutExt = relative.slice(0, -'.ts'.length);
            const parts = withoutExt.split(sep);
            const lastName = parts[parts.length - 1];

            if (lastName === 'index') {
                parts.pop();
                if (parts.length === 0) continue; // skip root index.ts
                const commandName = parts.join(':');
                indexFiles.set(commandName, fullPath);
            } else {
                const commandName = parts.join(':');
                flatFiles.set(commandName, fullPath);
            }
        }
    }
}
