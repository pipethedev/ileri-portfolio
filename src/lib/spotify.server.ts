import {
	SPOTIFY_CLIENT_ID,
	SPOTIFY_CLIENT_SECRET,
	SPOTIFY_REFRESH_TOKEN
} from '$app/env/private';
import type { NowPlaying } from './spotify';

export type { NowPlaying };

const idle = (configured: boolean): NowPlaying => ({
	configured,
	playing: false,
	title: null,
	artist: null,
	album: null,
	artwork: null,
	url: null,
	progressMs: null,
	durationMs: null,
	recent: false
});

function configured() {
	return Boolean(SPOTIFY_CLIENT_ID && SPOTIFY_CLIENT_SECRET && SPOTIFY_REFRESH_TOKEN);
}

async function accessToken() {
	const body = new URLSearchParams({
		grant_type: 'refresh_token',
		refresh_token: SPOTIFY_REFRESH_TOKEN!
	});

	const response = await fetch('https://accounts.spotify.com/api/token', {
		method: 'POST',
		headers: {
			Authorization: `Basic ${btoa(`${SPOTIFY_CLIENT_ID}:${SPOTIFY_CLIENT_SECRET}`)}`,
			'Content-Type': 'application/x-www-form-urlencoded'
		},
		body
	});

	if (!response.ok) throw new Error(`Spotify token refresh failed (${response.status})`);
	const data = (await response.json()) as { access_token: string };
	return data.access_token;
}

function trackPayload(
	item: {
		name?: string;
		artists?: { name: string }[];
		album?: { name?: string; images?: { url: string }[] };
		external_urls?: { spotify?: string };
		duration_ms?: number;
	},
	opts: { playing: boolean; recent: boolean; progressMs?: number | null }
): NowPlaying {
	return {
		configured: true,
		playing: opts.playing,
		title: item.name ?? null,
		artist: item.artists?.map((artist) => artist.name).join(', ') ?? null,
		album: item.album?.name ?? null,
		artwork: item.album?.images?.[0]?.url ?? null,
		url: item.external_urls?.spotify ?? null,
		progressMs: opts.progressMs ?? null,
		durationMs: item.duration_ms ?? null,
		recent: opts.recent
	};
}

export async function getNowPlaying(): Promise<NowPlaying> {
	if (!configured()) return idle(false);

	try {
		const token = await accessToken();
		const headers = { Authorization: `Bearer ${token}` };

		const current = await fetch('https://api.spotify.com/v1/me/player/currently-playing', {
			headers
		});

		if (current.status === 200) {
			const data = (await current.json()) as {
				is_playing?: boolean;
				progress_ms?: number;
				item?: Parameters<typeof trackPayload>[0] | null;
			};
			if (data.item) {
				return trackPayload(data.item, {
					playing: Boolean(data.is_playing),
					recent: false,
					progressMs: data.progress_ms ?? null
				});
			}
		}

		const recent = await fetch('https://api.spotify.com/v1/me/player/recently-played?limit=1', {
			headers
		});
		if (recent.ok) {
			const data = (await recent.json()) as {
				items?: { track?: Parameters<typeof trackPayload>[0] }[];
			};
			const track = data.items?.[0]?.track;
			if (track) {
				return trackPayload(track, { playing: false, recent: true, progressMs: null });
			}
		}

		return idle(true);
	} catch {
		return idle(configured());
	}
}
