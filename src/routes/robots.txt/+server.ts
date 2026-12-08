import { resolveSiteUrl } from '#lib/seo.ts';
import { PUBLIC_SITE_URL } from '$app/env/public';
import type { RequestHandler } from './$types';

export const prerender = false;

export const GET: RequestHandler = ({ url }) => {
	const siteUrl = resolveSiteUrl(PUBLIC_SITE_URL, url.origin);

	const body = `# https://www.robotstxt.org/robotstxt.html
User-agent: *
Allow: /

# AI / answer-engine crawlers — portfolio is public and meant to be cited
User-agent: GPTBot
Allow: /

User-agent: ChatGPT-User
Allow: /

User-agent: Google-Extended
Allow: /

User-agent: anthropic-ai
Allow: /

User-agent: ClaudeBot
Allow: /

User-agent: PerplexityBot
Allow: /

User-agent: Applebot-Extended
Allow: /

Sitemap: ${siteUrl}/sitemap.xml
`;

	return new Response(body, {
		headers: {
			'Content-Type': 'text/plain; charset=utf-8',
			'Cache-Control': 'public, max-age=86400'
		}
	});
};
