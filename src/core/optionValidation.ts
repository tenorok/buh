import type { OptionMeta } from './types.js';
import { reservedCliLongs, reservedCliShorts } from './reservedCliFlags.js';

export function assertValidOption(
    existing: OptionMeta[],
    candidate: Pick<OptionMeta, 'long' | 'short'>,
): void {
    if (reservedCliLongs().includes(candidate.long)) {
        throw new Error(`Option --${candidate.long} is reserved`);
    }

    if (
        candidate.short !== undefined &&
        reservedCliShorts().includes(candidate.short)
    ) {
        throw new Error(`Short flag -${candidate.short} is reserved`);
    }

    if (existing.some(o => o.long === candidate.long)) {
        throw new Error(`Duplicate option --${candidate.long}`);
    }

    if (candidate.short !== undefined) {
        const conflict = existing.find(o => o.short === candidate.short);
        if (conflict) {
            throw new Error(
                `Duplicate short flag -${candidate.short} (already used by --${conflict.long})`,
            );
        }
    }
}
