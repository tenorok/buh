import { describe, expect, it } from 'vitest';
import { RESERVED_CLI_FLAGS } from './reservedCliFlags.js';

describe('RESERVED_CLI_FLAGS', () => {
    it('содержит системный флаг help', () => {
        expect(RESERVED_CLI_FLAGS.help).toEqual({
            long: 'help',
            short: 'h',
        });
    });
});
