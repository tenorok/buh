import 'reflect-metadata';
import { Buh } from '../../../src/core/Buh.js';
import { OptionString, Required } from '../../../src/core/decorators.js';

export default class RequiredOptionCmd extends Buh {
    constructor(@Required @OptionString('id') private _id = '') {
        super();
    }

    async run(): Promise<void> {}
}
