import { spawn } from 'node:child_process'

export function sh(cmd: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, { shell: true, stdio: 'inherit' })
    child.on('close', (code) => {
      if (code === 0) {
        resolve()
      } else {
        const err = Object.assign(new Error(`Command failed with exit code ${code}: ${cmd}`), {
          exitCode: code,
        })
        reject(err)
      }
    })
    child.on('error', reject)
  })
}
