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

export async function loadContent() {
	const content = await client.fetch<unknown>(portfolioQuery);
	return contentSchema.validate(content, { stripUnknown: true, abortEarly: false });
}
