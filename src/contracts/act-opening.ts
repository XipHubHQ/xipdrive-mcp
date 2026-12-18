import { z } from 'zod';
export const ActOpening = z.uuidv4();
export type ActOpening = z.infer<typeof ActOpening>;
