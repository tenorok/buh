import {
    describe,
    expect,
    it,
    vi,
    beforeEach,
    afterEach,
    type MockInstance,
} from 'vitest';
import { sh, ShError } from './sh.js';

describe('sh', () => {
    describe('захват вывода', () => {
        it('всегда возвращает stdout в result.stdout', async () => {
            const result = await sh('echo hello', { stdout: 'silent' });
            expect(result.stdout.trim()).toBe('hello');
        });

        it('всегда возвращает stderr в result.stderr', async () => {
            const result = await sh('echo error >&2', { stderr: 'silent' });
            expect(result.stderr.trim()).toBe('error');
        });

        it('захватывает stdout и при режиме print', async () => {
            const result = await sh('echo world', { stdout: 'print' });
            expect(result.stdout.trim()).toBe('world');
        });

        it('захватывает stderr и при режиме print', async () => {
            const result = await sh('echo warn >&2', { stderr: 'print' });
            expect(result.stderr.trim()).toBe('warn');
        });
    });

    describe('режим print — трансляция в процесс', () => {
        let stdoutWrite: MockInstance;
        let stderrWrite: MockInstance;

        beforeEach(() => {
            stdoutWrite = vi
                .spyOn(process.stdout, 'write')
                .mockImplementation(() => true);
            stderrWrite = vi
                .spyOn(process.stderr, 'write')
                .mockImplementation(() => true);
        });

        afterEach(() => {
            stdoutWrite.mockRestore();
            stderrWrite.mockRestore();
        });

        it('stdout: print — пишет в process.stdout', async () => {
            await sh('echo hi', { stdout: 'print' });
            expect(stdoutWrite).toHaveBeenCalledWith('hi\n');
        });

        it('stdout: silent — не пишет в process.stdout', async () => {
            await sh('echo hi', { stdout: 'silent' });
            expect(stdoutWrite).not.toHaveBeenCalled();
        });

        it('stderr: print — пишет в process.stderr', async () => {
            await sh('echo err >&2', { stderr: 'print' });
            expect(stderrWrite).toHaveBeenCalledWith('err\n');
        });

        it('stderr: silent — не пишет в process.stderr', async () => {
            await sh('echo err >&2', { stderr: 'silent' });
            expect(stderrWrite).not.toHaveBeenCalled();
        });
    });

    describe('поля результата', () => {
        it('exitCode равен 0 при успехе', async () => {
            const result = await sh('true', { stdout: 'silent' });
            expect(result.exitCode).toBe(0);
        });

        it('signal равен null при обычном завершении', async () => {
            const result = await sh('true', { stdout: 'silent' });
            expect(result.signal).toBeNull();
        });

        it('cmd содержит исходную строку команды', async () => {
            const result = await sh('echo test', { stdout: 'silent' });
            expect(result.cmd).toBe('echo test');
        });
    });

    describe('ненулевой exit code', () => {
        it('по умолчанию reject с ShError', async () => {
            await expect(
                sh('exit 1', { stdout: 'silent', stderr: 'silent' }),
            ).rejects.toThrow(ShError);
        });

        it('ShError содержит result с exitCode', async () => {
            try {
                await sh('exit 42', { stdout: 'silent', stderr: 'silent' });
            } catch (err) {
                expect(err).toBeInstanceOf(ShError);
                expect((err as ShError).result.exitCode).toBe(42);
            }
        });

        it('ShError содержит result.stdout и result.stderr', async () => {
            try {
                await sh('echo out; echo err >&2; exit 1', {
                    stdout: 'silent',
                    stderr: 'silent',
                });
            } catch (err) {
                expect(err).toBeInstanceOf(ShError);
                expect((err as ShError).result.stdout.trim()).toBe('out');
                expect((err as ShError).result.stderr.trim()).toBe('err');
            }
        });

        it('rejectOnNonZeroExit: false — resolve с ненулевым exitCode', async () => {
            const result = await sh('exit 5', {
                stdout: 'silent',
                stderr: 'silent',
                rejectOnNonZeroExit: false,
            });
            expect(result.exitCode).toBe(5);
        });
    });

    describe('ошибка запуска процесса', () => {
        it('несуществующая команда завершается с ненулевым кодом и ShError', async () => {
            await expect(
                sh('__nonexistent_binary_xyz__', {
                    stdout: 'silent',
                    stderr: 'silent',
                }),
            ).rejects.toThrow(ShError);
        });
    });
});
