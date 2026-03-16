import { sh } from '../shell/sh.js'

export abstract class Buh {
  protected async sh(cmd: string): Promise<void> {
    await sh(cmd)
  }

  abstract run(): Promise<void>
}
