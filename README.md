# buh

[English](README.en.md)

`buh` — небольшой TypeScript-таск-раннер для репозитория: вместо длинных `npm scripts` вы описываете команды как TS-классы с типами, параметрами и автогенерацией help, а запускаете их единым образом: `buh <command> ...`.

Проект также может использоваться как npm-пакет, чтобы подключать такой же подход в других репозиториях.

## Зачем

- **Типы и структура**: команды — обычный TS-код, можно переиспользовать утилиты/клиенты/константы.
- **Документация рядом с кодом**: `--help` / `-h` строится из декораторов `@Help`, `@OptionString`, `@OptionBoolean`, `@Param`, `@Required`.
- **Единый UX запуска**: `buh --help`, `buh <command> --help`, предсказуемые опции и позиционные аргументы.

## Установка

Установите пакет в ваш репозиторий:

```bash
npm i -D @tenorok/buh
```

> Примечание: в пакете указаны peer dependencies `typescript` и `tsx`. Также для выполнения `.ts` команд используется ESM loader, ориентированный на современные версии Node.js (рекомендуется **Node 22+**).

## Быстрый старт

Создайте файл команды в каталоге команд (по умолчанию это `./.buh/commands`, см. ниже), например `.buh/commands/hello.ts`:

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

Соберите зависимости проекта и запустите:

```bash
npm run build
npx buh --help
npx buh hello --name=Alice
npx buh hello --name=Alice --loud
```

Более полный пример с обязательными полями, `choices`, `transform` и фрагментом сформированного `buh hello --help` — в разделе [Подробный пример команды](#подробный-пример-команды).

## TypeScript (`tsconfig`)

Для **запуска** команд отдельная настройка TypeScript не нужна: CLI трансформирует `.ts` файлы на лету с включёнными `experimentalDecorators`.

Для **редактора и проверки типов** (`tsc`, подсветка в IDE) добавьте каталог команд в `tsconfig.json` и включите legacy-декораторы:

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

- **`experimentalDecorators: true`** — обязательно: без этого TypeScript не принимает декораторы на параметрах конструктора (`@OptionString`, `@Param` и т.д.).
- **`".buh/**/*.ts"` в `include`** — файлы команд должны входить в проект TypeScript. Одного `.buh` недостаточно: нужен glob; иначе IDE покажет «Decorators are not valid here».
- **`emitDecoratorMetadata`** — для `buh` не требуется: метаданные опций и параметров собираются декораторами в рантайме.
- Если путь к командам переопределён в `Buhfile`, укажите в `include` соответствующий glob (например `"my-commands/**/*.ts"`).

Остальные опции (`target`, `module`, `strict`) подстройте под ваш проект; минимально важны `experimentalDecorators` и `include` каталога команд.

## Справочник декораторов

Публичные декораторы экспортируются из `@tenorok/buh`. Типы конфигов в коде пакета: `OptionStringConfig`, `OptionBooleanConfig`, `ParamConfig`, `ParamValueTransform`.

### `@Help(text, meta?)`

- **На классе команды**: краткий текст о том, что делает команда; опционально `meta.example` — строка для секции `Example:` в `buh <command> --help`.
- **На параметре конструктора** (рядом с `@OptionString`, `@OptionBoolean` или `@Param`): описание этой опции или позиционного аргумента; опционально `meta.example` — в справке показывается как `[e.g. …]` рядом с описанием.

Сигнатура: `Help(text: string, meta?: { example?: string })`.

Порядок относительно `@OptionString` / `@Param` может быть любым: если `@Help` выполнится после создания метаданных опции/параметра, текст и пример всё равно попадут в мету (дозапись в [`src/core/decorators.ts`](src/core/decorators.ts)).

### `@OptionString(long, config?)`

Строковая опция CLI. Сигнатура: `OptionString(long: string, config?: OptionStringConfig)`.

Объект `config`:

| Поле | Назначение |
|------|------------|
| `short?` | Короткий флаг (`-x`). В справке: `--long, -x`. Значение в argv: `--name=Alice` или `-n Alice`. |
| `choices?` | Список допустимых строк; ввод сравнивается после приведения к строке. В справке допустимые значения показываются в квадратных скобках, разделённые символом вертикальной черты. |
| `transform?` | Функция `(value: string) => string`: вызывается **после** проверки `choices`, **до** передачи значения в конструктор класса команды. |

В пределах одной команды имена `--long` и короткие флаги `-short` (если указаны) должны быть **уникальны**. Флаги `--help` и `-h` **зарезервированы** для встроенной справки — объявлять их как пользовательские опции нельзя. При нарушении загрузка файла команды завершится ошибкой.

### `@OptionBoolean(long, config?)`

Флаг `true` / `false`. Сигнатура: `OptionBoolean(long: string, config?: OptionBooleanConfig)`.

Объект `config`:

| Поле | Назначение |
|------|------------|
| `short?` | Короткий флаг, аналогично строковой опции. |

Те же правила уникальности и резервирования `--help` / `-h`, что и у `@OptionString` (см. выше).

Парсер понимает включение/выключение флага (в т.ч. формы вроде `--no-<long>` для отрицания).

### `@Param(name, config?)`

Позиционный аргумент. Сигнатура: `Param(name: string, config?: ParamConfig)`.

Объект `config`:

| Поле | Назначение |
|------|------------|
| `transform?` | Как у `@OptionString`: постобработка строки из argv до конструктора. |

В справке имя показывается как `<name>`. **Порядок позиционных аргументов в командной строке** совпадает с порядком **объявления** параметров конструктора (первый `@Param` в коде — первый аргумент после опций), см. исполнение в [`src/runner/executor.ts`](src/runner/executor.ts).

### `@Required`

Без параметров. Помечает опцию (`@OptionString` / `@OptionBoolean`) или позиционный параметр (`@Param`) как обязательные: при отсутствии значения выполнение завершится ошибкой, в справке к строке добавляется `(required)`. Совместим с любым порядком относительно `@Help` и декораторов опций/параметров.

## Формат `buh <command> --help`

- **Глобальная справка** (`buh`, `buh --help`, `buh -h` без имени команды): строка `Usage`, список команд с первой строкой классового `@Help`, подсказка про `buh <command> --help`.
- **Справка по команде** (`buh <command> --help` или `-h`): только текст из [`renderCommandHelp`](src/runner/help.ts) — **без** отдельной строки `Usage: buh hello ...`. Структура: абзац описания команды (классовый `@Help`), секция `Options:`, при наличии — `Parameters:`, при наличии `example` у класса — секция `Example:`.

### Порядок строк в секциях Options и Parameters

Строки выводятся в **том порядке, в каком элементы попали в массивы метаданных** при применении декораторов. Для параметров конструктора TypeScript вызывает декораторы в порядке **от последнего параметра к первому**, поэтому в справке список опций и параметров обычно идёт **в обратном порядке относительно объявления в конструкторе**. На выполнение это не влияет: позиционные аргументы и значения опций по-прежнему сопоставляются с нужными полями по индексу параметра.

## Подробный пример команды

Ниже — пример команды из репозитория пакета ([`.buh/commands/hello.ts`](.buh/commands/hello.ts)): обязательные опция и позиционный параметр, `choices`, `transform`, классовый `example` для справки.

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

Для этой команды `buh hello --help` печатает (после сборки пакета, из корня этого репозитория):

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

## Как работает обнаружение команд

По умолчанию `buh` ищет команды в папке `./.buh/commands` (относительно текущего рабочего каталога). Каталог `.buh` можно использовать и для других служебных файлов; путь к командам задаётся в `Buhfile` полем `commandsPath`.

- **Файлы `.ts`** сканируются рекурсивно внутри каталога команд.
- **Имя команды** — путь от корня каталога команд с разделителем `:`:
  - `.buh/commands/hello.ts` → `hello`
  - `.buh/commands/db/migrate.ts` → `db:migrate`
  - `.buh/commands/db/index.ts` → `db`
- Если существуют и `.buh/commands/db.ts`, и `.buh/commands/db/index.ts`, **приоритет у `db.ts`**.
- `index.ts` в корне каталога команд игнорируется.

## Конфигурация (`Buhfile.ts` / `Buhfile.js`)

Можно переопределить путь к командам: создайте `Buhfile.ts` (или `Buhfile.js`) в корне репозитория и экспортируйте конфиг по умолчанию.

```ts
import { type BuhConfig } from '@tenorok/buh';

export default {
  commandsPath: './my-commands',
} satisfies BuhConfig;
```

## Выполнение shell-команд

Внутри команды есть защищённый метод `this.sh(cmd, options?)` — запускает команду в shell, **всегда** захватывает `stdout` и `stderr` и возвращает объект `ShResult`.

```ts
protected async sh(cmd: Command | string, options?: ShOptions): Promise<ShResult>
```

### Опции (`ShOptions`)

| Поле | Тип | По умолчанию | Описание |
|------|-----|-------------|----------|
| `stdout` | `'print' \| 'silent'` | `'print'` | `'print'` — дублирует поток в терминал; `'silent'` — только захватывает. |
| `stderr` | `'print' \| 'silent'` | `'print'` | То же самое для потока ошибок. |
| `rejectOnNonZeroExit` | `boolean` | `true` | `false` — при ненулевом коде возвращает результат вместо исключения. |

### Результат (`ShResult`)

```ts
type ShResult = {
  cmd: string              // исходная строка команды
  exitCode: number | null  // код завершения (null если процесс убит сигналом)
  signal: NodeJS.Signals | null
  stdout: string           // захваченный stdout
  stderr: string           // захваченный stderr
}
```

### Ошибки

При ненулевом exit code выбрасывается `ShError` (наследует `Error`), у которой есть поле `result: ShResult`. Это позволяет прочитать захваченный вывод даже при падении команды.

### Примеры

Для сборки команды безопаснее использовать `Command`:

```ts
import { Command } from '@tenorok/buh'

const cmd = new Command('git').option('status')

// запустить и показать в терминале, как раньше
await this.sh(cmd)

// запустить тихо — вывод не пишется в терминал, но захватывается
await this.sh(cmd, { stdout: 'silent', stderr: 'silent' })

// получить stdout в переменную
const { stdout } = await this.sh('git rev-parse --short HEAD', { stdout: 'silent' })
const sha = stdout.trim()

// прочитать stderr при ошибке
import { ShError } from '@tenorok/buh'

try {
  await this.sh('make build', { stdout: 'silent', stderr: 'silent' })
} catch (err) {
  if (err instanceof ShError) {
    console.error(err.result.stderr)
  }
}

// grep возвращает код 1, если совпадений нет — это ожидаемо
const result = await this.sh('grep foo file.txt', {
  stdout: 'silent',
  rejectOnNonZeroExit: false,
})
if (result.exitCode === 0) {
  console.log('найдено:', result.stdout)
}
```

## Разработка пакета

Основные команды:

```bash
npm run build        # сборка (tsup) в dist/
npm run dev          # watch-режим сборки
npm test             # vitest (watch)
npm run test:run     # vitest (один прогон)
npm run format       # форматирование TS/JS-кода (Prettier)
npm run format:check # проверка форматирования без изменений
```

Стиль кода: Prettier, 4 пробела, точки с запятой, одинарные кавычки. Область форматирования — в [`.prettierignore`](.prettierignore) (`src/`, `test/`, `.buh/`, корневые `*.{ts,js}`); настройки стиля — в [`.prettierrc.json`](.prettierrc.json).

В VSCode/Cursor при сохранении `.ts` и `.js` файлов автоматически запускается Prettier (см. `.vscode/settings.json`; нужно расширение [Prettier](https://marketplace.visualstudio.com/items?itemName=esbenp.prettier-vscode)).

Pre-commit хук (Husky) перед каждым коммитом проверяет форматирование staged `.ts` и `.js` файлов и запускает все тесты. После `npm install` хук подключается автоматически через скрипт `prepare`.

Что попадает в `dist/` после сборки:

- `dist/cli.js`: CLI entrypoint (то, что запускается, когда вы вызываете `buh`).
- `dist/index.js` и `dist/index.d.ts`: библиотечный entrypoint для `import { Buh, OptionString, OptionBoolean, ... } from '@tenorok/buh'`.
- `dist/loader.js`: ESM loader, который нужен CLI, чтобы импортировать и выполнять пользовательские `.ts` команды «на лету».

Нюанс по сборке loader:

- loader собирается отдельным entrypoint и помечает `esbuild` как `external`, потому что `esbuild` внутри использует CJS `require`, а бандлить его в ESM нельзя (это сознательное ограничение сборки).

Архитектурно:

- `src/cli.ts`: entrypoint CLI (`buh`), сканирование команд, help, запуск.
- `src/discovery/*`: загрузка конфига (`Buhfile.*`) и сканер `commandsPath`.
- `src/core/*`: базовый класс `Buh` и декораторы/metadata для опций/параметров.
- `src/runner/*`: парсинг argv, рендер help, исполнение команды (инстанс класса и вызов `run()`).
- `src/loader.ts`: ESM loader, который на лету трансформирует `.ts` команды через `esbuild` с включёнными `experimentalDecorators`.

## Лицензия

MIT — см. [LICENSE](LICENSE).
