import { describe, expect, it } from 'vitest';
import {
	MAX_SENSITIVE_REASONS,
	MAX_SENSITIVE_REASON_LENGTH,
	getPostPreviewSensitiveReasons,
	isPostPreviewSensitive,
	normalizeSensitiveReasons,
	normalizeSensitiveState
} from './sensitiveContent';

describe('sensitiveContent utils', () => {
	it('normalise, nettoie, dédoublonne (insensible à la casse) et borne les causes', () => {
		const raw = [
			'  Nudité  ',
			'nudité',
			'Spoiler   fin',
			'',
			'   ',
			'A'.repeat(MAX_SENSITIVE_REASON_LENGTH + 20)
		];
		const res = normalizeSensitiveReasons(raw);
		expect(res).toEqual(['Nudité', 'Spoiler fin', 'A'.repeat(MAX_SENSITIVE_REASON_LENGTH)]);
	});

	it('parse une chaîne JSON ou séparée par virgules', () => {
		expect(normalizeSensitiveReasons('["Nudité","Violence"]')).toEqual(['Nudité', 'Violence']);
		expect(normalizeSensitiveReasons('Nudité, Spoiler, nudité')).toEqual(['Nudité', 'Spoiler']);
		expect(normalizeSensitiveReasons('')).toEqual([]);
	});

	it('limite le nombre de causes à MAX_SENSITIVE_REASONS', () => {
		const many = Array.from({ length: MAX_SENSITIVE_REASONS + 5 }, (_, i) => `Cause ${i + 1}`);
		expect(normalizeSensitiveReasons(many)).toHaveLength(MAX_SENSITIVE_REASONS);
	});

	it('vide les causes lorsque isSensitive est faux', () => {
		expect(normalizeSensitiveState(false, ['Nudité'])).toEqual({
			isSensitive: false,
			sensitiveReasons: []
		});
		expect(normalizeSensitiveState('false', '["Nudité"]')).toEqual({
			isSensitive: false,
			sensitiveReasons: []
		});
		expect(normalizeSensitiveState('true', '["Nudité", "Spoiler"]')).toEqual({
			isSensitive: true,
			sensitiveReasons: ['Nudité', 'Spoiler']
		});
	});

	it('détecte si un aperçu de post doit être masqué (post entier ou premier panneau)', () => {
		expect(isPostPreviewSensitive({ isSensitive: true, mediaUrls: [] })).toBe(true);
		expect(
			isPostPreviewSensitive({
				isSensitive: false,
				mediaUrls: [{ type: 'image', content: '/media/a.webp', isSensitive: true }]
			})
		).toBe(true);
		expect(
			isPostPreviewSensitive({
				isSensitive: false,
				mediaUrls: [
					{ type: 'image', content: '/media/a.webp' },
					{ type: 'image', content: '/media/b.webp', isSensitive: true }
				]
			})
		).toBe(false);

		expect(
			getPostPreviewSensitiveReasons({
				isSensitive: false,
				mediaUrls: [
					{
						type: 'image',
						content: '/media/a.webp',
						isSensitive: true,
						sensitiveReasons: ['Nudité']
					}
				]
			})
		).toEqual(['Nudité']);
	});
});
