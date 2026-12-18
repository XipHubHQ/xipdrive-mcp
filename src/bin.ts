#!/usr/bin/env node
/**
 * The server as an agent's host starts it. Standard output belongs to the protocol,
 * so a setting that is wrong is told on standard error, and the process ends with an error.
 */
import { boot } from './lib/boot.js';

boot(process.env).catch((failure: unknown) => {
  process.stderr.write(
    `xipdrive-mcp: ${failure instanceof Error ? failure.message : String(failure)}\n`,
  );
  process.exitCode = 1;
});
