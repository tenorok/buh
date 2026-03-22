# buh

`buh` — небольшой TypeScript-таск-раннер для репозитория: вместо длинных `npm scripts` вы описываете команды как TS-классы с типами, параметрами и автогенерацией help, а запускаете их единым образом: `buh <command> ...`.

Проект также может использоваться как npm-пакет, чтобы подключать такой же подход в других репозиториях.

## Зачем

- **Типы и структура**: команды — обычный TS-код, можно переиспользовать утилиты/клиенты/константы.
- **Документация рядом с кодом**: `--help` строится из декораторов `@Help`, `@OptionString` / `@OptionBoolean`, `@Param`.
- **Единый UX запуска**: `buh --help`, `buh <command> --help`, предсказуемые опции/позиционные аргументы.

## Установка

Установите пакет в ваш репозиторий:

```bash
npm i -D @tenorok/buh
```

> Примечание: в пакете указаны peer dependencies `typescript` и `tsx`. Также для выполнения `.ts` команд используется ESM loader, ориентированный на современные версии Node.js (рекомендуется **Node 22+**).

## Быстрый старт

Создайте команду `commands/hello.ts`:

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
    await this.sh(cmd.get())
  }
}
```

Соберите пакет и запустите:

```bash
npm run build
npx buh --help
npx buh hello --name=Alice
npx buh hello --name=Alice recipientName --loud
```

## Как работает обнаружение команд

По умолчанию `buh` ищет команды в папке `./buh` (относительно текущего рабочего каталога).

- **Файлы `.ts`** сканируются рекурсивно.
- **Имя команды** — это путь от `commands/` с разделителем `:`:
  - `commands/hello.ts` → `hello`
  - `commands/db/migrate.ts` → `db:migrate`
  - `commands/db/index.ts` → `db`
- Если существуют и `commands/db.ts`, и `commands/db/index.ts`, **приоритет у `db.ts`**.
- `commands/index.ts` (корневой) игнорируется.

## Конфигурация (`Buhfile.ts` / `Buhfile.js`)

Можно переопределить путь к командам: создайте `Buhfile.ts` (или `Buhfile.js`) в корне репозитория и экспортируйте конфиг по умолчанию.

```ts
import { type BuhConfig } from '@tenorok/buh';

export default {
  commandsPath: './my-commands',
} satisfies BuhConfig;
```

## Аргументы, опции и help

`buh` поддерживает:

- **Глобальный help**: `buh` или `buh --help` (список команд).
- **Help по команде**: `buh <command> --help`.
- **Строковые опции** через `@OptionString('long', { short?: 'x', choices?, transform? })`:
  - `--name=Alice` или `-n Alice` (если задан `short`)
  - опционально `choices` (ограничение допустимых значений) и `transform` (постобработка после валидации)
- **Флаги** через `@OptionBoolean('long', { short?: 'x' })`:
  - корректно парсятся как boolean (`--loud`, `--no-loud`)
- **Позиционные параметры** через `@Param('name')` в порядке объявления в конструкторе.
- **Обязательность**:
  - `@Required` помечает опцию/параметр обязательным (при отсутствии будет ошибка выполнения).

## Выполнение shell-команд

Внутри команды есть `this.sh(cmd: string)` — запускает строку команды в shell с наследованием stdio (удобно для “тасков”).

Для сборки команды безопаснее использовать `Command`:

```ts
import { Command } from '@tenorok/buh'

const cmd = new Command('git')
  .option('status')

await this.sh(cmd)
```

## Разработка пакета

Основные команды:

```bash
npm run build   # сборка (tsup) в dist/
npm run dev     # watch-режим сборки
npm test        # vitest
```

Что попадает в `dist/` после сборки:

- `dist/cli.js`: CLI entrypoint (то, что запускается, когда вы вызываете `buh`).
- `dist/index.js` и `dist/index.d.ts`: библиотечный entrypoint для `import { Buh, OptionString, OptionBoolean, ... } from '@tenorok/buh'`.
- `dist/loader.js`: ESM loader, который нужен CLI, чтобы импортировать и выполнять пользовательские `.ts` команды “на лету”.

Нюанс по сборке loader:

- loader собирается отдельным entrypoint и помечает `esbuild` как `external`, потому что `esbuild` внутри использует CJS `require`, а бандлить его в ESM нельзя (это сознательное ограничение сборки).

Архитектурно:

- `src/cli.ts`: entrypoint CLI (`buh`), сканирование команд, help, запуск.
- `src/discovery/*`: загрузка конфига (`Buhfile.*`) и сканер `commandsPath`.
- `src/core/*`: базовый класс `Buh` и декораторы/metadata для опций/параметров.
- `src/runner/*`: парсинг argv, рендер help, исполнение команды (инстанс класса и вызов `run()`).
- `src/loader.ts`: ESM loader, который на лету трансформирует `.ts` команды через `esbuild` с включёнными `experimentalDecorators`.
