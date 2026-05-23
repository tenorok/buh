import 'reflect-metadata';
import { Buh } from '../../../src/core/Buh.js';
import { OptionString } from '../../../src/core/decorators.js';

export default class ChoicesCmd extends Buh {
    constructor(
        @OptionString('mode', { choices: ['a', 'b'] }) private _mode = 'a',
    ) {
        super();
    }

    async run(): Promise<void> {}
}
