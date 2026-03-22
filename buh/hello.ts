import {
  Buh,
  Command,
  Help,
  Required,
  OptionString,
  OptionBoolean,
  Param,
} from '../src/index.js';

function capitalizeFirst(v: string): string {
  return v[0].toUpperCase() + v.slice(1);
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

    @Required
    // TODO: Выводить example в help
    @Help('Message recipient first name', { example: 'John' })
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
    const greeting = `${this.message}, ${this.firstName} ${this.lastName}`;
    const cmd = new Command('echo');
    cmd.param(this.loud ? greeting.toUpperCase() : greeting);
    await this.sh(cmd);
  }
}
