import { PUBLIC_VITRINE_URL } from '$app/env/public';

const DEFAULT_VITRINE_URL = 'https://sauce-et-ail.delicieux-squelette.xyz';

/**
 * Construit l'URL complète vers le Wiki hébergé sur la vitrine (ex. `utilisation/installer-telephone/`).
 */
export function getWikiUrl(path = ''): string {
	const base = (PUBLIC_VITRINE_URL || DEFAULT_VITRINE_URL).replace(/\/+$/, '');
	const cleanPath = path.replace(/^\/+/, '');
	return cleanPath ? `${base}/wiki/${cleanPath}` : `${base}/wiki/`;
}
