import { loadContent } from '#lib/sanity.server.ts';
import { buildPageSeo, resolveSiteUrl } from '#lib/seo.ts';
import { PUBLIC_SITE_URL } from '$app/env/public';
import type { PageServerLoad } from './$types';

export const prerender = false;

export const load: PageServerLoad = async ({ url }) => {
	const content = await loadContent();
	const siteUrl = resolveSiteUrl(PUBLIC_SITE_URL, url.origin);
	return {
		content,
		seo: buildPageSeo(content, siteUrl)
	};
};
