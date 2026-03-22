import { Buh, Command, Help, Required, Option, Param } from '../dist/index.js'

@Help('Say hello to someone', { example: 'buh hello --name=Alice' })
export default class Hello extends Buh {
  constructor(
    @Required
    @Help('Name to greet')
    @Option('name', { short: 'n' })
    private name = 'World',

    @Help('Greet loudly')
    @Option('loud')
    private loud = false,

    @Help('Message recipient')
    @Param('recipient')
    private recipient?: string,
  ) { super() }

  async run() {
    const greeting = `Hello, ${this.name}!${this.recipient ? ` (for ${this.recipient})` : ''}`
    const cmd = new Command('echo')
    cmd.param(this.loud ? greeting.toUpperCase() : greeting)
    await this.sh(cmd.get())
  }
}
