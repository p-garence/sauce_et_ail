import { describe, expect, it } from 'vitest';
import {
	DEFAULT_CONTENT_DEFAULTS_RAW,
	DEFAULT_FEDERATION_SETTINGS,
	DEFAULT_MEDIA_SETTINGS,
	DEFAULT_PERFORMANCE_SETTINGS,
	DEFAULT_PRIVACY_SETTINGS
} from './instanceDefaults';
import { DEFAULT_INSTANCE_SETTINGS } from '#lib/server/instance/instanceSettings.ts';

describe('instanceDefaults — cohérence de la source de vérité unique', () => {
	it('respecte les invariants de pagination et anti-DoS', () => {
		expect(DEFAULT_PERFORMANCE_SETTINGS.postsPerGrid % 3).toBe(0);
		expect(DEFAULT_PERFORMANCE_SETTINGS.postsPerScroll).toBeLessThanOrEqual(
			DEFAULT_PERFORMANCE_SETTINGS.maxPostsPerRequest
		);
		expect(DEFAULT_PERFORMANCE_SETTINGS.commentsPerLoad).toBeLessThanOrEqual(
			DEFAULT_PERFORMANCE_SETTINGS.maxCommentsPerRequest
		);
		expect(DEFAULT_PERFORMANCE_SETTINGS.usersPerPage).toBeLessThanOrEqual(
			DEFAULT_PERFORMANCE_SETTINGS.maxUsersSearchLimit
		);
	});

	it('aligne la fédération par défaut avec le mode public de l’instance', () => {
		expect(DEFAULT_FEDERATION_SETTINGS.enabled).toBe(DEFAULT_PRIVACY_SETTINGS.isPublicInstance);
	});

	it('garantit des limites médias et contenus par défaut cohérentes', () => {
		expect(DEFAULT_MEDIA_SETTINGS.maxMediaSizeMb).toBe(1000);
		expect(DEFAULT_MEDIA_SETTINGS.orphanGracePeriodHours).toBe(24);
		expect(DEFAULT_CONTENT_DEFAULTS_RAW.defaultFeeds[0]?.timeWindow).toBe('all');
		expect(DEFAULT_INSTANCE_SETTINGS.contentDefaults.defaultFeedConfig?.timeWindow).toBe('all');
	});
});
