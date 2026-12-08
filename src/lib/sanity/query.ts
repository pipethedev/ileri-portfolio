export const portfolioQuery = /* groq */ `*[_type == "portfolio" && _id == "portfolio"][0]{
	profile {
		name, role, location, timeZone, timeZoneLabel, utcOffset, email,
		"photo": photo.asset->url,
		headline, intro, offClock, offClockNote, offClockLead, featuredIntro
	},
	roles[]{
		_key, company, role, type, location, country, period, url,
		"logo": logo.asset->url,
		summary, diagram, caption, featured
	},
	posts[]{ _key, title, href, date, summary },
	postsUrl,
	stack[]{ _key, label, items[]{ _key, name, icon } },
	links[]{ _key, label, href },
	opening {
		clip, clipTitle, shout, caption, hint,
		"audio": audio.asset->url,
		"paperBall": paperBall.asset->url,
		"paperSheet": paperSheet.asset->url
	},
	squad[]{ _key, name, number, move, label, skin, hair },
	copy { work, writing, stack, offClock, contact, allPosts, readPost, workNote,
		squadNote, footerStatus, emailLink, locationSticker, spoilersSticker },
	seo { title, description }
}`;
