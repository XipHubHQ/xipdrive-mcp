/**
 * The server as an agent's host starts it: booted from the process's environment as
 * the module loads, so each test loads it afresh; a setting that is wrong is told on standard
 * error, never on standard output, which belongs to the protocol, and ends the process with an
 * error. The start itself stands in here, whose own spec runs it.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';

const made = vi.hoisted(() => ({
  boot: vi.fn<(env: Readonly<Record<string, string | undefined>>) => Promise<unknown>>(),
}));

vi.mock('./lib/boot.js', () => ({ boot: made.boot }));

const exitCode = process.exitCode;

afterEach(() => {
  process.exitCode = exitCode;
  vi.resetModules();
});

describe('the server started by its host', () => {
  it('is booted from the process environment, and says nothing when it starts', async () => {
    made.boot.mockResolvedValue(undefined);
    const written = vi.spyOn(process.stderr, 'write').mockReturnValue(true);
    await import('./bin.js');
    expect(made.boot).toHaveBeenCalledWith(process.env);
    expect(written).not.toHaveBeenCalled();
    expect(process.exitCode).toBe(exitCode);
  });

  it('tells a setting that is wrong on standard error, and ends with an error', async () => {
    made.boot.mockRejectedValue(new Error('XIPDRIVE_API_KEY is not set.'));
    const written = vi.spyOn(process.stderr, 'write').mockReturnValue(true);
    await import('./bin.js');
    await vi.waitFor(() => {
      expect(process.exitCode).toBe(1);
    });
    expect(written).toHaveBeenCalledWith('xipdrive-mcp: XIPDRIVE_API_KEY is not set.\n');
  });
});
