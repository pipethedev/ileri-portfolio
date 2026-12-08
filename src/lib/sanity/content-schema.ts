import * as Yup from 'yup';

const text = Yup.string().defined();
const optionalText = Yup.string().transform((value) => value ?? undefined).optional();
const optionalUrl = optionalText.url();

export const toolSchema = Yup.object({
	_key: text,
	name: text,
	icon: optionalText
});

export const roleSchema = Yup.object({
	_key: text,
	company: text,
	role: text,
	type: text,
	location: text,
	country: optionalText,
	logo: optionalUrl,
	period: optionalText,
	url: optionalUrl,
	summary: optionalText,
	diagram: optionalText.oneOf(['ledger', 'market', 'deploy'] as const),
	caption: optionalText,
	featured: Yup.boolean().nullable().default(false)
});

export const playerSchema = Yup.object({
	_key: text,
	name: text,
	number: Yup.number().integer().required(),
	move: Yup.string().oneOf(['cold', 'juggle', 'pump'] as const).required(),
	label: text,
	skin: text,
	hair: text
});

export const openingSchema = Yup.object({
	clip: text.url().required().test('https', 'Use an HTTPS embed URL', (value) => value.startsWith('https://')),
	clipTitle: text,
	shout: text,
	caption: text,
	hint: text,
	audio: text.url().required(),
	paperBall: text.url().required(),
	paperSheet: text.url().required()
});

export const contentSchema = Yup.object({
	profile: Yup.object({
		name: text.required(),
		role: text,
		location: text,
		timeZone: text.required().test('time-zone', 'Use a valid IANA time zone', (value) => {
			try {
				new Intl.DateTimeFormat('en', { timeZone: value });
				return true;
			} catch {
				return false;
			}
		}),
		timeZoneLabel: text,
		utcOffset: Yup.number().min(-12).max(14).required(),
		email: text.email().required(),
		photo: optionalUrl,
		headline: text,
		intro: Yup.array(text).ensure().defined(),
		offClock: text,
		offClockNote: optionalText,
		offClockLead: text,
		featuredIntro: text
	}).required(),
	roles: Yup.array(roleSchema).ensure().defined(),
	posts: Yup.array(Yup.object({
		_key: text,
		title: text,
		href: text.url().required(),
		date: text.required().test('date', 'Use a valid date', (value) => Number.isFinite(Date.parse(value))),
		summary: text
	})).ensure().defined(),
	postsUrl: optionalUrl,
	stack: Yup.array(Yup.object({
		_key: text,
		label: text,
		items: Yup.array(toolSchema).ensure().defined()
	})).ensure().defined(),
	links: Yup.array(Yup.object({ _key: text, label: text, href: text.url().required() })).ensure().defined(),
	opening: openingSchema.required(),
	squad: Yup.array(playerSchema).ensure().defined(),
	copy: Yup.object({
		work: text,
		writing: text,
		stack: text,
		offClock: text,
		contact: text,
		allPosts: text,
		readPost: text,
		workNote: text,
		squadNote: text,
		footerStatus: text,
		emailLink: text,
		locationSticker: text,
		spoilersSticker: text
	}).required(),
	seo: Yup.object({ title: text, description: text }).required()
});
