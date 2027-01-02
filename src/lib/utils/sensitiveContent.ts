import type { CarouselItem } from '#lib/types/posts.ts';

export const MAX_SENSITIVE_REASONS = 8;
export const MAX_SENSITIVE_REASON_LENGTH = 60;

/**
 * Normalise une liste de causes de contenu sensible :
 * trim, suppression des doublons (insensible à la casse), longueur max et nombre max.
 */
export function normalizeSensitiveReasons(raw: unknown): string[] {
	let items: unknown[] = [];

	if (Array.isArray(raw)) {
		items = raw;
	} else if (typeof raw === 'string') {
		const trimmed = raw.trim();
		if (!trimmed) return [];
		if (trimmed.startsWith('[')) {
			try {
				const parsed = JSON.parse(trimmed);
				if (Array.isArray(parsed)) {
					items = parsed;
				}
			} catch {
				items = trimmed.split(',');
			}
		} else {
			items = trimmed.split(',');
		}
	}

	const seen = new Set<string>();
	const result: string[] = [];

	for (const entry of items) {
		if (typeof entry !== 'string') continue;
		const cleaned = entry.replace(/\s+/g, ' ').trim().slice(0, MAX_SENSITIVE_REASON_LENGTH);
		if (!cleaned) continue;
		const key = cleaned.toLocaleLowerCase();
		if (seen.has(key)) continue;
		seen.add(key);
		result.push(cleaned);
		if (result.length >= MAX_SENSITIVE_REASONS) break;
	}

	return result;
}

/**
 * Retourne un couple cohérent { isSensitive, sensitiveReasons } :
 * si `isSensitive` est faux, la liste des causes est systématiquement vidée.
 */
export function normalizeSensitiveState(
	rawSensitive: unknown,
	rawReasons: unknown
): { isSensitive: boolean; sensitiveReasons: string[] } {
	const isSensitive =
		rawSensitive === true ||
		rawSensitive === 'true' ||
		rawSensitive === '1' ||
		rawSensitive === 'on';
	if (!isSensitive) {
		return { isSensitive: false, sensitiveReasons: [] };
	}
	return {
		isSensitive: true,
		sensitiveReasons: normalizeSensitiveReasons(rawReasons)
	};
}

/**
 * Indique si l'aperçu (miniature de grille, lecteur vidéo) d'un post doit être masqué :
 * vrai si le post entier est sensible OU si son premier panneau est sensible.
 */
export function isPostPreviewSensitive(post: {
	isSensitive?: boolean | null;
	mediaUrls?: CarouselItem[] | null;
}): boolean {
	if (post.isSensitive) return true;
	const first = post.mediaUrls?.[0];
	return Boolean(first?.isSensitive);
}

/**
 * Retourne les causes à afficher pour l'aperçu d'un post (post entier ou premier panneau).
 */
export function getPostPreviewSensitiveReasons(post: {
	isSensitive?: boolean | null;
	sensitiveReasons?: string[] | null;
	mediaUrls?: CarouselItem[] | null;
}): string[] {
	if (post.isSensitive) {
		return normalizeSensitiveReasons(post.sensitiveReasons);
	}
	const first = post.mediaUrls?.[0];
	if (first?.isSensitive) {
		return normalizeSensitiveReasons(first.sensitiveReasons);
	}
	return [];
}
