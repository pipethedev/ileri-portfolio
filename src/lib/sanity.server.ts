import { createClient } from '@sanity/client';
import { PUBLIC_SANITY_API_VERSION, PUBLIC_SANITY_DATASET, PUBLIC_SANITY_PROJECT_ID } from '$app/env/public';
import { contentSchema } from './sanity/content-schema';
import { portfolioQuery } from './sanity/query';

const client = createClient({
	projectId: PUBLIC_SANITY_PROJECT_ID,
	dataset: PUBLIC_SANITY_DATASET,
	apiVersion: PUBLIC_SANITY_API_VERSION,
	perspective: 'published',
	useCdn: false
});

const EDUCATION =
	'Before the terminals it was chalkboards. I loved math — represented my school in almost every competition I went for — and studied Computer Science at Landmark University.';

export async function loadContent() {
	const content = await client.fetch<unknown>(portfolioQuery);
	const parsed = await contentSchema.validate(content, { stripUnknown: true, abortEarly: false });

	// Keep the live CMS copy, but don't drop this detail if Studio hasn't caught up yet.
	if (!parsed.profile.intro.some((paragraph) => /landmark university/i.test(paragraph))) {
		parsed.profile.intro = [...parsed.profile.intro, EDUCATION];
	}

	return parsed;
}
