/** First letters of the first two words, e.g. "The Pitt" -> "TP". */
export function initials(name: string): string {
	return name
		.split(' ')
		.filter(Boolean)
		.slice(0, 2)
		.map((w) => w[0])
		.join('')
		.toUpperCase();
}
