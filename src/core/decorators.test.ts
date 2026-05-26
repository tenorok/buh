import { describe, expect, it } from 'vitest';
import 'reflect-metadata';
import {
    Help,
    OptionBoolean,
    OptionString,
    Param,
    Required,
} from './decorators.js';
import { getCommandMeta, getOptions, getParams } from './metadata.js';
import { Buh } from './Buh.js';

describe('декораторы', () => {
    it('@Help на классе — CommandMeta', () => {
        @Help('Описание команды', { example: 'buh demo' })
        class Demo extends Buh {
            async run() {}
        }
        expect(getCommandMeta(Demo)).toEqual({
            help: 'Описание команды',
            example: 'buh demo',
        });
    });

    it('@OptionString / @OptionBoolean с short и choices', () => {
        class Cmd extends Buh {
            constructor(
                @OptionString('name', { short: 'n' }) _a = '',
                @OptionString('mode', { choices: ['a', 'b'] as const })
                _b = 'a',
                @OptionBoolean('loud', { short: 'l' }) _c = false,
            ) {
                super();
            }
            async run() {}
        }
        const proto = Cmd.prototype as object;
        const opts = getOptions(proto);
        expect(opts).toHaveLength(3);
        const byLong = Object.fromEntries(opts.map(o => [o.long, o]));
        expect(byLong.name).toMatchObject({
            short: 'n',
            type: 'string',
            required: false,
        });
        expect(byLong.mode).toMatchObject({
            choices: ['a', 'b'],
            type: 'string',
            required: false,
        });
        expect(byLong.loud).toMatchObject({
            short: 'l',
            type: 'boolean',
            required: false,
        });
    });

    it('@Param с transform в метаданных', () => {
        const upper = (v: string) => v.toUpperCase();
        class Cmd extends Buh {
            constructor(@Param('user', { transform: upper }) _u = '') {
                super();
            }
            async run() {}
        }
        const params = getParams(Cmd.prototype as object);
        expect(params).toHaveLength(1);
        expect(params[0].name).toBe('user');
        expect(params[0].transform?.('x')).toBe('X');
    });

    it('@Help после @OptionString дописывает help в уже созданную мету', () => {
        class Cmd extends Buh {
            constructor(@OptionString('out') @Help('Путь вывода') _o = '') {
                super();
            }
            async run() {}
        }
        expect(getOptions(Cmd.prototype as object)[0].help).toBe('Путь вывода');
    });

    it('@Help до @OptionString — help попадает в OptionMeta', () => {
        class Cmd extends Buh {
            constructor(@Help('Имя') @OptionString('name') _n = '') {
                super();
            }
            async run() {}
        }
        expect(getOptions(Cmd.prototype as object)[0].help).toBe('Имя');
    });

    it('@Help с example на параметре — example в OptionMeta и ParamMeta', () => {
        class Cmd extends Buh {
            constructor(
                @Help('Имя', { example: 'Ada' }) @OptionString('name') _n = '',
                @Help('Файл', { example: 'a.txt' }) @Param('file') _f = '',
            ) {
                super();
            }
            async run() {}
        }
        const proto = Cmd.prototype as object;
        expect(getOptions(proto)[0]).toMatchObject({
            help: 'Имя',
            example: 'Ada',
        });
        expect(getParams(proto)[0]).toMatchObject({
            help: 'Файл',
            example: 'a.txt',
        });
    });

    it('@Required после опции — required: true', () => {
        class Cmd extends Buh {
            constructor(@OptionString('id') @Required _i = '') {
                super();
            }
            async run() {}
        }
        expect(getOptions(Cmd.prototype as object)[0].required).toBe(true);
    });

    it('@Required до опции — required: true', () => {
        class Cmd extends Buh {
            constructor(@Required @OptionString('id') _i = '') {
                super();
            }
            async run() {}
        }
        expect(getOptions(Cmd.prototype as object)[0].required).toBe(true);
    });

    it('метаданные параметров конструктора на prototype', () => {
        class Cmd extends Buh {
            constructor(@Param('x') _x?: string) {
                super();
            }
            async run() {}
        }
        expect(getParams(Cmd.prototype as object)).toHaveLength(1);
        expect(getParams(Cmd.prototype as object)[0].name).toBe('x');
    });

    it('два @OptionString с одним long — ошибка при определении класса', () => {
        expect(() => {
            class Cmd extends Buh {
                constructor(
                    @OptionString('name') _a = '',
                    @OptionString('name') _b = '',
                ) {
                    super();
                }
                async run() {}
            }
            void Cmd;
        }).toThrow(/Duplicate option --name/);
    });

    it('одинаковый short у разных long — ошибка', () => {
        expect(() => {
            class Cmd extends Buh {
                constructor(
                    @OptionString('a', { short: 'x' }) _a = '',
                    @OptionBoolean('b', { short: 'x' }) _b = false,
                ) {
                    super();
                }
                async run() {}
            }
            void Cmd;
        }).toThrow(/Duplicate short flag -x/);
    });

    it('@OptionBoolean("help") — зарезервированное имя', () => {
        expect(() => {
            class Cmd extends Buh {
                constructor(@OptionBoolean('help') _h = false) {
                    super();
                }
                async run() {}
            }
            void Cmd;
        }).toThrow(/Option --help is reserved/);
    });

    it('short: "h" — зарезервированный флаг', () => {
        expect(() => {
            class Cmd extends Buh {
                constructor(@OptionString('host', { short: 'h' }) _h = '') {
                    super();
                }
                async run() {}
            }
            void Cmd;
        }).toThrow(/Short flag -h is reserved/);
    });
});
