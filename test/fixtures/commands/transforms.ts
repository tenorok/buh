import 'reflect-metadata';
import { Buh } from '../../../src/core/Buh.js';
import { OptionString, Param } from '../../../src/core/decorators.js';

export default class TransformsCmd extends Buh {
    constructor(
        @OptionString('name', { transform: v => v.toUpperCase() })
        public opt = '',
        @Param('pos', { transform: v => `${v}!` }) public pos?: string,
    ) {
        super();
    }

    async run(): Promise<void> {
        (
            globalThis as {
                __buhTransformResult?: { opt: string; pos?: string };
            }
        ).__buhTransformResult = {
            opt: this.opt,
            pos: this.pos,
        };
    }
}
