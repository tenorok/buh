import { describe, expect, it } from 'vitest';
import { Command } from './Command.js';

describe('Command', () => {
    it('цепочка env, option, param и get()', () => {
        const cmd = new Command('echo')
            .env('FOO', 'bar')
            .option('-n')
            .option('--tag', 'v')
            .param('hello world');
        expect(cmd.get()).toBe('FOO="bar" echo -n --tag="v" "hello world"');
    });

    it('option без значения — только имя флага', () => {
        expect(new Command('git').option('--version').get()).toBe(
            'git --version',
        );
    });

    it('только базовая команда', () => {
        expect(new Command('ls').get()).toBe('ls');
    });
});
