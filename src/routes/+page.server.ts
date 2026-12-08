import { loadContent } from '#lib/sanity.server.ts';
import type { PageServerLoad } from './$types';

export const prerender = false;

export const load: PageServerLoad = async () => ({ content: await loadContent() });
