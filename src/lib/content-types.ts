import type { InferType } from 'yup';
import type { contentSchema, openingSchema, playerSchema, roleSchema, toolSchema } from './sanity/content-schema';

export type Content = InferType<typeof contentSchema>;
export type Role = InferType<typeof roleSchema>;
export type Tool = InferType<typeof toolSchema>;
export type Player = InferType<typeof playerSchema>;
export type Move = Player['move'];
export type Opening = InferType<typeof openingSchema>;
