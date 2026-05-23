import { Buh } from '../../../src/core/Buh.js';

export default class Ok extends Buh {
    async run(): Promise<void> {
        (globalThis as { __buhOkRun?: boolean }).__buhOkRun = true;
    }
}
