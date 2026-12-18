/**
 * What the server itself refuses, each as a code and no sentence, as the public API
 * tells its refusals: the agent reads the code, and the package's page in the developer docs
 * says what it means. The codes are the contracts' (`MCP_REFUSALS`), each with its words. The
 * API's own refusals are the SDK's, a status and a code.
 */
import type { McpRefusalCode } from '../contracts/index.js';

export type RefusalCode = McpRefusalCode;

export class Refusal extends Error {
  override readonly name = 'Refusal';
  readonly code: RefusalCode;

  constructor(code: RefusalCode) {
    super(code);
    this.code = code;
  }
}
