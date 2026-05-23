import { resolve, join } from 'node:path';
import { existsSync } from 'node:fs';

export interface BuhConfig {
    commandsPath: string;
}

const DEFAULT_CONFIG: BuhConfig = {
    commandsPath: './.buh/commands',
};

export async function loadConfig(cwd: string): Promise<BuhConfig> {
    const candidates = [join(cwd, 'Buhfile.ts'), join(cwd, 'Buhfile.js')];

    for (const candidate of candidates) {
        if (existsSync(candidate)) {
            try {
                const mod = (await import(candidate)) as {
                    default?: Partial<BuhConfig>;
                };
                const userConfig = mod.default ?? {};
                return {
                    ...DEFAULT_CONFIG,
                    ...userConfig,
                    commandsPath: resolve(
                        cwd,
                        userConfig.commandsPath ?? DEFAULT_CONFIG.commandsPath,
                    ),
                };
            } catch {
                // ignore load errors, use defaults
            }
        }
    }

    return {
        ...DEFAULT_CONFIG,
        commandsPath: resolve(cwd, DEFAULT_CONFIG.commandsPath),
    };
}
