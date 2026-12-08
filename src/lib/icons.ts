import {
	siCaddy,
	siClickhouse,
	siConsul,
	siDocker,
	siGo,
	siGrafana,
	siGraphql,
	siKubernetes,
	siLaravel,
	siLinux,
	siMongodb,
	siMysql,
	siNextdotjs,
	siNomad,
	siPhp,
	siPostgresql,
	siPrometheus,
	siRabbitmq,
	siReact,
	siRedis,
	siTypescript,
	siVault
} from 'simple-icons';

export interface Icon {
	/** SVG path on a 24×24 grid. */
	path: string;
	/** Brand colour, shown on hover. */
	hex: string;
}

const pick = ({ path, hex }: Icon): Icon => ({ path, hex });

/** Brand marks keyed by each Sanity stack item's icon field. */
export const icons: Record<string, Icon> = {
	caddy: pick(siCaddy),
	clickhouse: pick(siClickhouse),
	consul: pick(siConsul),
	docker: pick(siDocker),
	go: pick(siGo),
	grafana: pick(siGrafana),
	graphql: pick(siGraphql),
	kubernetes: pick(siKubernetes),
	laravel: pick(siLaravel),
	linux: pick(siLinux),
	mongodb: pick(siMongodb),
	mysql: pick(siMysql),
	nextjs: pick(siNextdotjs),
	nomad: pick(siNomad),
	php: pick(siPhp),
	postgresql: pick(siPostgresql),
	prometheus: pick(siPrometheus),
	rabbitmq: pick(siRabbitmq),
	react: pick(siReact),
	redis: pick(siRedis),
	typescript: pick(siTypescript),
	vault: pick(siVault)
};

/** Very dark or very light brand colours vanish on one of the themes. */
export function isExtreme(hex: string) {
	const [r, g, b] = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
	const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
	return luminance < 0.12 || luminance > 0.9;
}
