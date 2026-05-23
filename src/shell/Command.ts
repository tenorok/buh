export class Command {
    private readonly parts: string[] = [];
    private readonly envParts: string[] = [];

    constructor(cmd: string) {
        this.parts.push(cmd);
    }

    env(name: string, value: string): this {
        this.envParts.push(`${name}="${value}"`);
        return this;
    }

    option(name: string, value?: string): this {
        if (value !== undefined) {
            this.parts.push(`${name}="${value}"`);
        } else {
            this.parts.push(name);
        }
        return this;
    }

    param(value: string): this {
        this.parts.push(`"${value}"`);
        return this;
    }

    get(): string {
        const env =
            this.envParts.length > 0 ? this.envParts.join(' ') + ' ' : '';
        return env + this.parts.join(' ');
    }
}
