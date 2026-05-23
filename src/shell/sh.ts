import { spawn } from 'node:child_process';

export type ShStreamMode = 'print' | 'silent';

export type ShOptions = {
    stdout?: ShStreamMode;
    stderr?: ShStreamMode;
    rejectOnNonZeroExit?: boolean;
};

export type ShResult = {
    cmd: string;
    exitCode: number | null;
    signal: NodeJS.Signals | null;
    stdout: string;
    stderr: string;
};

export class ShError extends Error {
    constructor(
        message: string,
        public readonly result: ShResult,
    ) {
        super(message);
        this.name = 'ShError';
    }
}

export function sh(cmd: string, options: ShOptions = {}): Promise<ShResult> {
    const {
        stdout: stdoutMode = 'print',
        stderr: stderrMode = 'print',
        rejectOnNonZeroExit = true,
    } = options;

    return new Promise((resolve, reject) => {
        const child = spawn(cmd, {
            shell: true,
            stdio: ['inherit', 'pipe', 'pipe'],
        });

        let stdoutBuf = '';
        let stderrBuf = '';

        child.stdout!.on('data', (chunk: Buffer) => {
            const text = chunk.toString();
            stdoutBuf += text;
            if (stdoutMode === 'print') {
                process.stdout.write(text);
            }
        });

        child.stderr!.on('data', (chunk: Buffer) => {
            const text = chunk.toString();
            stderrBuf += text;
            if (stderrMode === 'print') {
                process.stderr.write(text);
            }
        });

        child.on('error', reject);

        child.on('close', (code, signal) => {
            const result: ShResult = {
                cmd,
                exitCode: code,
                signal: signal as NodeJS.Signals | null,
                stdout: stdoutBuf,
                stderr: stderrBuf,
            };

            if (rejectOnNonZeroExit && code !== 0) {
                reject(
                    new ShError(
                        `Command failed with exit code ${code}: ${cmd}`,
                        result,
                    ),
                );
            } else {
                resolve(result);
            }
        });
    });
}
