import { defineEnvVars } from '@sveltejs/kit/env';
import * as Yup from 'yup';

export const variables = defineEnvVars({
	PUBLIC_SANITY_PROJECT_ID: {
		public: true,
		static: true,
		schema: (value) => Yup.string().required().validateSync(value),
		description: 'Sanity project containing the portfolio.'
	},
	PUBLIC_SANITY_DATASET: {
		public: true,
		static: true,
		schema: (value) => Yup.string().required().validateSync(value),
		description: 'Sanity dataset containing published portfolio content.'
	},
	PUBLIC_SANITY_API_VERSION: {
		public: true,
		static: true,
		schema: (value) => Yup.string().required().validateSync(value),
		description: 'Pinned Sanity API date.'
	},
	PUBLIC_SITE_URL: {
		public: true,
		static: true,
		schema: (value) =>
			Yup.string()
				.trim()
				.transform((next) => next || undefined)
				.url()
				.optional()
				.validateSync(value),
		description: 'Canonical site origin used for SEO, sitemap, and Open Graph URLs.'
	},
	SPOTIFY_CLIENT_ID: {
		public: false,
		schema: (value) =>
			Yup.string()
				.trim()
				.transform((next) => next || undefined)
				.optional()
				.validateSync(value),
		description: 'Spotify app client id for the on-air radio.'
	},
	SPOTIFY_CLIENT_SECRET: {
		public: false,
		schema: (value) =>
			Yup.string()
				.trim()
				.transform((next) => next || undefined)
				.optional()
				.validateSync(value),
		description: 'Spotify app client secret for the on-air radio.'
	},
	SPOTIFY_REFRESH_TOKEN: {
		public: false,
		schema: (value) =>
			Yup.string()
				.trim()
				.transform((next) => next || undefined)
				.optional()
				.validateSync(value),
		description: 'Spotify refresh token with user-read-currently-playing and user-read-recently-played.'
	}
});
