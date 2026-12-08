import type { Content } from './content-types';

export const DEFAULT_SITE_URL = 'https://ileri.wtf';

const clip = (value: string, max: number) => {
	const text = value.replace(/\s+/g, ' ').trim();
	if (text.length <= max) return text;
	const cut = text.slice(0, max - 1);
	const at = cut.lastIndexOf(' ');
	return `${(at > 40 ? cut.slice(0, at) : cut).trimEnd()}…`;
};

const absolute = (siteUrl: string, pathOrUrl: string) => {
	if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
	return new URL(pathOrUrl.startsWith('/') ? pathOrUrl : `/${pathOrUrl}`, `${siteUrl}/`).href;
};

/** Prefer an explicit site URL; otherwise trust the request origin. */
export function resolveSiteUrl(candidate?: string | null, requestOrigin?: string | null) {
	const fromEnv = candidate?.trim().replace(/\/$/, '');
	if (fromEnv) return fromEnv;
	const fromRequest = requestOrigin?.trim().replace(/\/$/, '');
	if (fromRequest && !fromRequest.includes('localhost') && !fromRequest.includes('127.0.0.1')) {
		return fromRequest;
	}
	return DEFAULT_SITE_URL;
}

export function buildPageSeo(content: Content, siteUrl: string) {
	const { profile, roles, stack, links, seo, posts } = content;
	const featured = roles.filter((role) => role.featured);
	const companies = featured.map((role) => role.company);
	const skills = stack.flatMap((group) => group.items.map((item) => item.name));
	const plainHeadline = profile.headline.replace(/\*/g, '').replace(/\s+/g, ' ').trim();
	const intro = profile.intro[0]?.replace(/\s+/g, ' ').trim() ?? '';

	const title = seo.title.trim() || `${profile.name} · ${profile.role}`;
	const description = clip(
		seo.description.trim().length >= 120
			? seo.description
			: [
					`${profile.name} is a ${profile.role.toLowerCase()} in ${profile.location}.`,
					companies.length
						? `Building at ${companies.slice(0, 3).join(', ').replace(/, ([^,]*)$/, ' and $1')}.`
						: null,
					intro || plainHeadline
				]
					.filter(Boolean)
					.join(' '),
		160
	);

	const image = absolute(siteUrl, '/og.jpg');
	const photo = profile.photo ? absolute(siteUrl, profile.photo) : absolute(siteUrl, '/me/ileri.jpg');
	const canonical = `${siteUrl}/`;
	const sameAs = [
		...new Set([...links.map((link) => link.href).filter(Boolean), 'https://link.chess.com/friend/LLJ7TW'])
	];
	const keywords = [
		profile.name,
		profile.role,
		profile.location,
		'portfolio',
		'software engineer',
		...companies,
		...skills.slice(0, 16)
	];

	const jsonLd = {
		'@context': 'https://schema.org',
		'@graph': [
			{
				'@type': 'WebSite',
				'@id': `${siteUrl}/#website`,
				url: canonical,
				name: title,
				description,
				inLanguage: 'en',
				publisher: { '@id': `${siteUrl}/#person` }
			},
			{
				'@type': 'ProfilePage',
				'@id': `${siteUrl}/#profilepage`,
				url: canonical,
				name: title,
				description,
				isPartOf: { '@id': `${siteUrl}/#website` },
				about: { '@id': `${siteUrl}/#person` },
				mainEntity: { '@id': `${siteUrl}/#person` },
				inLanguage: 'en'
			},
			{
				'@type': 'Person',
				'@id': `${siteUrl}/#person`,
				name: profile.name,
				url: canonical,
				image: {
					'@type': 'ImageObject',
					url: photo,
					contentUrl: photo
				},
				jobTitle: profile.role,
				email: `mailto:${profile.email}`,
				description,
				knowsAbout: skills,
				sameAs,
				homeLocation: {
					'@type': 'Place',
					name: profile.location,
					address: {
						'@type': 'PostalAddress',
						addressLocality: profile.location,
						addressCountry: 'NG'
					}
				},
				worksFor: featured.map((role) => ({
					'@type': 'Organization',
					name: role.company,
					url: role.url || undefined,
					sameAs: role.url || undefined
				})),
				hasOccupation: {
					'@type': 'Occupation',
					name: profile.role,
					occupationLocation: {
						'@type': 'City',
						name: profile.location
					},
					skills: skills.join(', ')
				}
			},
			...posts.slice(0, 8).map((post) => ({
				'@type': 'BlogPosting',
				headline: post.title,
				url: post.href,
				datePublished: post.date,
				description: post.summary,
				author: { '@id': `${siteUrl}/#person` },
				isPartOf: { '@id': `${siteUrl}/#website` }
			}))
		]
	};

	return {
		title,
		description,
		canonical,
		siteUrl,
		image,
		imageAlt: `${profile.name} — ${profile.role}`,
		photo,
		keywords: [...new Set(keywords.map((item) => item.trim()).filter(Boolean))],
		robots: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
		themeColorLight: '#f5f3ee',
		themeColorDark: '#0d0d0b',
		locale: 'en_NG',
		type: 'profile' as const,
		twitterCard: 'summary_large_image' as const,
		author: profile.name,
		email: profile.email,
		sameAs,
		jsonLd
	};
}

export type PageSeo = ReturnType<typeof buildPageSeo>;
