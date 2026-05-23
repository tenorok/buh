import 'reflect-metadata';
import { Buh } from '../../../src/core/Buh.js';
import { Help } from '../../../src/core/decorators.js';

@Help('Краткое описание для списка команд')
export default class Described extends Buh {
    async run() {}
}
