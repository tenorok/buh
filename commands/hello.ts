import { Buh, Command, Help, Required, Option, Param } from '../src/index.js'

@Help('Say hello to someone', { example: 'buh hello --message=hello Artem Kurbatov' })
export default class Hello extends Buh {
  constructor(
    @Required
    @Help('Message type')
    @Option('message', { short: 'm', choices: ['hello', 'bye'] })
    private message: 'hello' | 'bye',

    @Help('Greet loudly')
    @Option('loud')
    private loud = false,

    @Required
    @Help('Message recipient first name')
    @Param('firstName')
    private firstName?: string,

    @Help('Message recipient last name')
    @Param('lastName')
    private lastName: string = '',
  ) { super() }

  async run() {
    const greeting = `${this.message}, ${this.firstName} ${this.lastName}`;
    const cmd = new Command('echo');
    cmd.param(this.loud ? greeting.toUpperCase() : greeting);
    await this.sh(cmd);
  }
}
