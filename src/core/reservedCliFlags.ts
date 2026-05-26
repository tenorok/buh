export type ReservedCliFlag = {
    long: string;
    short: string;
};

export const RESERVED_CLI_FLAGS = {
    help: { long: 'help', short: 'h' },
} as const satisfies Record<string, ReservedCliFlag>;

export type ReservedCliFlagId = keyof typeof RESERVED_CLI_FLAGS;

export function reservedCliLongs(): readonly string[] {
    return Object.values(RESERVED_CLI_FLAGS).map(flag => flag.long);
}

export function reservedCliShorts(): readonly string[] {
    return Object.values(RESERVED_CLI_FLAGS).map(flag => flag.short);
}

export function reservedCliAliases(): Record<string, string[]> {
    return Object.fromEntries(
        Object.values(RESERVED_CLI_FLAGS).map(flag => [
            flag.long,
            [flag.short],
        ]),
    );
}

export function getReservedCliFlag<T extends ReservedCliFlagId>(
    id: T,
): (typeof RESERVED_CLI_FLAGS)[T] {
    return RESERVED_CLI_FLAGS[id];
}
