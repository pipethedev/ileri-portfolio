import { getNowPlaying } from '#lib/spotify.server.ts';
import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

export const prerender = false;

export const GET: RequestHandler = async () => {
	const playing = await getNowPlaying();
	return json(playing, {
		headers: {
			'Cache-Control': 'public, s-maxage=15, stale-while-revalidate=45'
		}
	});
};
