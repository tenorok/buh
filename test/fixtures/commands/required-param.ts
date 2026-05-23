import 'reflect-metadata';
import { Buh } from '../../../src/core/Buh.js';
import { Param, Required } from '../../../src/core/decorators.js';

export default class RequiredParamCmd extends Buh {
    constructor(@Required @Param('slot') private _slot?: string) {
        super();
    }

    async run(): Promise<void> {}
}
