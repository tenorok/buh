import { Command } from '../shell/Command.js'
import { sh } from '../shell/sh.js'

export abstract class Buh {
  protected async sh(cmd: Command | string): Promise<void> {
    await sh(typeof cmd === 'string' ? cmd : cmd.get())
  }

  abstract run(): Promise<void>
}
