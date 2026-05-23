import { Command } from '../shell/Command.js';
import { sh, ShOptions, ShResult } from '../shell/sh.js';

export abstract class Buh {
    protected async sh(
        cmd: Command | string,
        options?: ShOptions,
    ): Promise<ShResult> {
        return sh(typeof cmd === 'string' ? cmd : cmd.get(), options);
    }

    abstract run(): Promise<void>;
}
