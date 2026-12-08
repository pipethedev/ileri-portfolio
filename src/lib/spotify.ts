export type NowPlaying = {
	configured: boolean;
	playing: boolean;
	title: string | null;
	artist: string | null;
	album: string | null;
	artwork: string | null;
	url: string | null;
	progressMs: number | null;
	durationMs: number | null;
	recent: boolean;
};
