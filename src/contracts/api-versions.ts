import { z } from 'zod';
export const CURRENT_API_VERSION = '2026-09-26';
export const API_VERSIONS = [CURRENT_API_VERSION] as const;
export const ApiVersion = z.enum(API_VERSIONS);
export type ApiVersion = z.infer<typeof ApiVersion>;
export const API_VERSION_HEADER = 'Xip-Version';
