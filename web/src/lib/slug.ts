/** « Rotation externe d'épaule » → « rotation-externe-d-epaule » (identifiant d'exercice). */
export function slugify(text: string, maxLength = 80): string {
	return text
		.normalize('NFD')
		.replace(/\p{M}/gu, '') // retire les accents
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-+|-+$/g, '')
		.slice(0, maxLength)
		.replace(/-+$/, '');
}
