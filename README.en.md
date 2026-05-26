# buh

[Русский](README.md)

`buh` is a small TypeScript task runner for a repository: instead of long `npm scripts`, you describe commands as TS classes with types, parameters, and auto-generated help, and run them uniformly: `buh <command> ...`.

The project can also be used as an npm package to bring the same approach to other repositories.

## Why

- **Types and structure**: commands are plain TS code; you can reuse utilities, clients, and constants.
- **Documentation next to the code**: `--help` / `-h` is built from `@Help`, `@OptionString`, `@OptionBoolean`, `@Param`, `@Required` decorators.
- **Consistent UX**: `buh --help`, `buh <command> --help`, predictable options and positional arguments.

## Installation

Install the package in your repository:

```bash
npm i -D @tenorok/buh
```

> Note: the package declares peer dependencies `typescript` and `tsx`. Running `.ts` commands also uses an ESM loader aimed at modern Node.js versions (**Node 22+** recommended).

## Quick start

Create a command file in the commands directory (by default `./.buh/commands`, see below), e.g. `.buh/commands/hello.ts`:

```ts
import { Buh, Command, Help, OptionString, OptionBoolean, Param } from '@tenorok/buh'

@Help('Say hello to someone', { example: 'buh hello --name=Alice' })
export default class Hello extends Buh {
  constructor(
    @Help('Name to greet') @OptionString('name', { short: 'n' }) private name = 'World',
    @Help('Greet loudly') @OptionBoolean('loud') private loud = false,
    @Help('Message recipient') @Param('recipient') private recipient?: string,
  ) { super() }

  async run() {
    const greeting = `Hello, ${this.name}!${this.recipient ? ` (for ${this.recipient})` : ''}`
    const cmd = new Command('echo')
    cmd.param(this.loud ? greeting.toUpperCase() : greeting)
    await this.sh(cmd)
  }
}
```

Install project dependencies and run:

```bash
npm run build
npx buh --help
npx buh hello --name=Alice
npx buh hello --name=Alice --loud
```

A fuller example with required fields, `choices`, `transform`, and a snippet of generated `buh hello --help` is in [Detailed command example](#detailed-command-example).

## TypeScript (`tsconfig`)

You do **not** need a separate TypeScript setup to **run** commands: the CLI transforms `.ts` files on the fly with `experimentalDecorators` enabled.

For the **editor and type checking** (`tsc`, IDE diagnostics), add the commands directory to `tsconfig.json` and enable legacy decorators:

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "experimentalDecorators": true,
    "strict": true,
    "skipLibCheck": true
  },
  "include": ["src", ".buh/**/*.ts"]
}
```

- **`experimentalDecorators: true`** — required; without it TypeScript rejects decorators on constructor parameters (`@OptionString`, `@Param`, etc.).
- **`".buh/**/*.ts"` in `include`** — command files must be part of the TypeScript project. A bare `.buh` entry is not enough; use a glob, or the IDE will show «Decorators are not valid here».
- **`emitDecoratorMetadata`** — not required for `buh`: option and parameter metadata is collected by decorators at runtime.
- If the commands path is overridden in `Buhfile`, use a matching glob in `include` (e.g. `"my-commands/**/*.ts"`).

Adjust other options (`target`, `module`, `strict`) to match your project; the essentials are `experimentalDecorators` and including the commands directory.

## Decorator reference

Public decorators are exported from `@tenorok/buh`. Config types in the package code: `OptionStringConfig`, `OptionBooleanConfig`, `ParamConfig`, `ParamValueTransform`.

### `@Help(text, meta?)`

- **On the command class**: short text describing what the command does; optional `meta.example` — string for the `Example:` section in `buh <command> --help`.
- **On a constructor parameter** (next to `@OptionString`, `@OptionBoolean`, or `@Param`): description of that option or positional argument; optional `meta.example` — shown in help as `[e.g. …]` next to the description.

Signature: `Help(text: string, meta?: { example?: string })`.

Order relative to `@OptionString` / `@Param` can be arbitrary: if `@Help` runs after option/parameter metadata is created, the text and example still end up in the meta (see merge logic in [`src/core/decorators.ts`](src/core/decorators.ts)).

### `@OptionString(long, config?)`

String CLI option. Signature: `OptionString(long: string, config?: OptionStringConfig)`.

The `config` object:

| Field | Purpose |
|------|---------|
| `short?` | Short flag (`-x`). In help: `--long, -x`. Value in argv: `--name=Alice` or `-n Alice`. |
| `choices?` | List of allowed strings; input is compared after string coercion. In help, allowed values are shown in square brackets, separated by a vertical bar. |
| `transform?` | Function `(value: string) => string`: called **after** `choices` validation, **before** the value is passed to the command class constructor. |

Within a single command, `--long` names and `-short` flags (when set) must be **unique**. The `--help` and `-h` flags are **reserved** for built-in help — you cannot declare them as user options. Violations fail when the command file is loaded.

### `@OptionBoolean(long, config?)`

`true` / `false` flag. Signature: `OptionBoolean(long: string, config?: OptionBooleanConfig)`.

The `config` object:

| Field | Purpose |
|------|---------|
| `short?` | Short flag, same as for string options. |

Same uniqueness and `--help` / `-h` reservation rules as `@OptionString` (see above).

The parser understands enabling/disabling the flag (including forms like `--no-<long>` for negation).

### `@Param(name, config?)`

Positional argument. Signature: `Param(name: string, config?: ParamConfig)`.

The `config` object:

| Field | Purpose |
|------|---------|
| `transform?` | Same as `@OptionString`: post-process the argv string before the constructor. |

In help, the name is shown as `<name>`. **The order of positional arguments on the command line** matches the **declaration** order of constructor parameters (the first `@Param` in code is the first argument after options); see execution in [`src/runner/executor.ts`](src/runner/executor.ts).

### `@Required`

No parameters. Marks an option (`@OptionString` / `@OptionBoolean`) or positional parameter (`@Param`) as required: if the value is missing, execution fails with an error, and `(required)` is appended in help. Compatible with any order relative to `@Help` and option/parameter decorators.

## Format of `buh <command> --help`

- **Global help** (`buh`, `buh --help`, `buh -h` without a command name): `Usage` line, list of commands with the first line of class-level `@Help`, hint about `buh <command> --help`.
- **Per-command help** (`buh <command> --help` or `-h`): only text from [`renderCommandHelp`](src/runner/help.ts) — **without** a separate `Usage: buh hello ...` line. Structure: paragraph with command description (class-level `@Help`), `Options:` section, `Parameters:` if present, `Example:` if the class has `example`.

### Order of lines in Options and Parameters sections

Lines are printed in **the order elements were pushed into the metadata arrays** when decorators ran. For constructor parameters, TypeScript invokes decorators **from the last parameter to the first**, so in help the options and parameters lists are usually **reverse** of the declaration order in the constructor. Execution is unaffected: positional args and option values are still bound to the correct fields by parameter index.

## Detailed command example

Below is an example command from this package’s repo ([`.buh/commands/hello.ts`](.buh/commands/hello.ts)): required option and positional parameter, `choices`, `transform`, class-level `example` for help.

```ts
import {
  Buh,
  Command,
  Help,
  Required,
  OptionString,
  OptionBoolean,
  Param,
} from '@tenorok/buh'

function capitalizeFirst(v: string): string {
  return v[0].toUpperCase() + v.slice(1)
}

@Help('Say hello to someone', { example: 'buh hello --message=hello Artem Kurbatov' })
export default class Hello extends Buh {
  constructor(
    @Required
    @Help('Message type')
    @OptionString('message', {
      short: 'm',
      choices: ['hello', 'bye'],
      transform: capitalizeFirst,
    })
    private message: string,

    @Help('Greet loudly')
    @OptionBoolean('loud')
    private loud = false,

    @Help('Message appeal', { example: 'mr.' })
    @OptionString('appeal', {
      short: 'a',
    })
    private appeal: string,

    @Required
    @Help('Message recipient first name', { example: 'john' })
    @Param('firstName', {
      transform: capitalizeFirst,
    })
    private firstName?: string,

    @Help('Message recipient last name')
    @Param('lastName', {
      transform: capitalizeFirst,
    })
    private lastName: string = '',
  ) { super() }

  async run() {
    const greeting = [this.message, this.appeal, this.firstName, this.lastName].filter(Boolean).join(' ')
    const cmd = new Command('echo')
    cmd.param(this.loud ? greeting.toUpperCase() : greeting)
    await this.sh(cmd)
  }
}
```

For this command, `buh hello --help` prints (after building the package, from this repo root):

```
Say hello to someone

Options:
  --appeal, -a            Message appeal [e.g. mr.]
  --loud                  Greet loudly
  --message, -m           Message type [hello|bye] (required)

Parameters:
  <lastName>              Message recipient last name
  <firstName>             Message recipient first name [e.g. john] (required)

Example:
  buh hello --message=hello Artem Kurbatov
```

## How command discovery works

By default `buh` looks for commands in `./.buh/commands` (relative to the current working directory). The `.buh` directory can also hold other service files; the commands path is set in `Buhfile` via `commandsPath`.

- **`.ts` files** are scanned recursively inside the commands directory.
- **Command name** is the path from the commands root with `:` as separator:
  - `.buh/commands/hello.ts` → `hello`
  - `.buh/commands/db/migrate.ts` → `db:migrate`
  - `.buh/commands/db/index.ts` → `db`
- If both `.buh/commands/db.ts` and `.buh/commands/db/index.ts` exist, **`db.ts` wins**.
- `index.ts` at the root of the commands directory is ignored.

## Configuration (`Buhfile.ts` / `Buhfile.js`)

You can override the commands path: create `Buhfile.ts` (or `Buhfile.js`) at the repo root and export the default config.

```ts
import { type BuhConfig } from '@tenorok/buh';

export default {
  commandsPath: './my-commands',
} satisfies BuhConfig;
```

## Running shell commands

Inside a command there is a protected method `this.sh(cmd, options?)` — runs a command in the shell, **always** captures `stdout` and `stderr`, and returns a `ShResult` object.

```ts
protected async sh(cmd: Command | string, options?: ShOptions): Promise<ShResult>
```

### Options (`ShOptions`)

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `stdout` | `'print' \| 'silent'` | `'print'` | `'print'` — also writes the stream to the terminal; `'silent'` — captures only. |
| `stderr` | `'print' \| 'silent'` | `'print'` | Same for the error stream. |
| `rejectOnNonZeroExit` | `boolean` | `true` | `false` — return the result instead of throwing when the exit code is non-zero. |

### Result (`ShResult`)

```ts
type ShResult = {
  cmd: string              // original command string
  exitCode: number | null  // exit code (null if the process was killed by a signal)
  signal: NodeJS.Signals | null
  stdout: string           // captured stdout
  stderr: string           // captured stderr
}
```

### Errors

When the exit code is non-zero, a `ShError` (extends `Error`) is thrown. It carries a `result: ShResult` field, so you can read the captured output even when the command fails.

### Examples

Prefer `Command` for safe command construction:

```ts
import { Command } from '@tenorok/buh'

const cmd = new Command('git').option('status')

// run and print to terminal, same as before
await this.sh(cmd)

// run silently — output is not printed but is still captured
await this.sh(cmd, { stdout: 'silent', stderr: 'silent' })

// capture stdout into a variable
const { stdout } = await this.sh('git rev-parse --short HEAD', { stdout: 'silent' })
const sha = stdout.trim()

// read stderr on failure
import { ShError } from '@tenorok/buh'

try {
  await this.sh('make build', { stdout: 'silent', stderr: 'silent' })
} catch (err) {
  if (err instanceof ShError) {
    console.error(err.result.stderr)
  }
}

// grep exits with code 1 when no matches are found — that is expected
const result = await this.sh('grep foo file.txt', {
  stdout: 'silent',
  rejectOnNonZeroExit: false,
})
if (result.exitCode === 0) {
  console.log('found:', result.stdout)
}
```

## Package development

Main commands:

```bash
npm run build        # build (tsup) to dist/
npm run dev          # watch mode for the build
npm test             # vitest (watch)
npm run test:run     # vitest (single run)
npm run format       # format TS/JS code (Prettier)
npm run format:check # check formatting without writing
```

Code style: Prettier, 4 spaces, semicolons, single quotes. Format scope is defined in [`.prettierignore`](.prettierignore) (`src/`, `test/`, `.buh/`, root `*.{ts,js}`); style options — in [`.prettierrc.json`](.prettierrc.json).

In VSCode/Cursor, Prettier runs automatically when you save `.ts` and `.js` files (see `.vscode/settings.json`; requires the [Prettier](https://marketplace.visualstudio.com/items?itemName=esbenp.prettier-vscode) extension).

The pre-commit hook (Husky) checks formatting of staged `.ts` and `.js` files and runs all tests before each commit. After `npm install`, the hook is set up automatically via the `prepare` script.

What ends up in `dist/` after build:

- `dist/cli.js`: CLI entrypoint (what runs when you invoke `buh`).
- `dist/index.js` and `dist/index.d.ts`: library entrypoint for `import { Buh, OptionString, OptionBoolean, ... } from '@tenorok/buh'`.
- `dist/loader.js`: ESM loader needed by the CLI to import and run user `.ts` commands on the fly.

Build nuance for the loader:

- the loader is built as a separate entrypoint and marks `esbuild` as `external`, because `esbuild` internally uses CJS `require` and cannot be bundled into ESM (an intentional build constraint).

Architecture:

- `src/cli.ts`: CLI entrypoint (`buh`), command scanning, help, execution.
- `src/discovery/*`: config loading (`Buhfile.*`) and `commandsPath` scanner.
- `src/core/*`: base class `Buh` and decorators/metadata for options/parameters.
- `src/runner/*`: argv parsing, help rendering, command execution (class instance and `run()`).
- `src/loader.ts`: ESM loader that transforms `.ts` commands on the fly via `esbuild` with `experimentalDecorators` enabled.

## License

MIT — see [LICENSE](LICENSE).
