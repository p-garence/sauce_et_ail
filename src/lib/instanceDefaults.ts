/**
 * @module lib/instanceDefaults
 * @description Source de vérité unique des valeurs par défaut de configuration d'une instance.
 * Importée à la fois par le schéma Drizzle (`schema/instanceSettings.ts`) et par le service
 * serveur (`server/instance/instanceSettings.ts`) afin d'éviter toute divergence.
 */

import type {
	InstanceContentDefaults,
	InstanceFederationSettings,
	InstanceGeneralSettings,
	InstanceMediaSettings,
	InstancePerformanceSettings,
	InstancePrivacySettings
} from '#lib/types/index.ts';

export const DEFAULT_ALLOWED_BUILTIN_ICON_PACKS: string[] = ['lucide', 'original'];
export const DEFAULT_ICON_PACK = 'lucide';

export const DEFAULT_PERFORMANCE_SETTINGS: InstancePerformanceSettings = {
	postsPerScroll: 10,
	postsPerGrid: 12,
	trendingTagsLimit: 10,
	messagesPerChat: 30,
	notificationsPerLoad: 15,
	commentsPerLoad: 10,
	usersPerPage: 20,
	maxPostsPerRequest: 48,
	maxCommentsPerRequest: 50,
	maxCommentLength: 2000,
	maxUsersSearchLimit: 20,
	adminItemsPerPage: 20
};

export const DEFAULT_PRIVACY_SETTINGS: InstancePrivacySettings = {
	isPublicInstance: true,
	defaultPostVisibility: 'public',
	defaultStoryVisibility: 'public',
	defaultRequireFollowRequest: false,
	defaultRequireMessageApproval: false,
	defaultShowFollowers: true,
	defaultShowFollowing: true
};

export const DEFAULT_MEDIA_SETTINGS: InstanceMediaSettings = {
	maxMediaSizeMb: 1000,
	defaultStorageQuotaBytes: 2 * 1024 * 1024 * 1024, // 2 Go
	orphanGracePeriodHours: 24,
	storyDurationHours: 24,
	instanceStorageQuotaBytes: null
};

export const DEFAULT_CONTENT_DEFAULTS_RAW: Pick<
	InstanceContentDefaults,
	'defaultGroups' | 'defaultFeeds' | 'defaultMaxInvites'
> = {
	defaultGroups: [{ name: 'Amis proches', color: '#10b981' }],
	defaultFeeds: [
		{
			name: 'Chronologique',
			source: 'public',
			sortMode: 'chrono',
			timeWindow: 'all'
		}
	],
	defaultMaxInvites: 10
};

export const DEFAULT_GENERAL_SETTINGS: InstanceGeneralSettings = {
	instanceName: 'Sauce et Ail',
	instanceDescription: 'Réseau social auto-hébergé respectueux de la vie privée',
	instanceIconUrl: null,
	instanceRules: '',
	defaultLocale: 'fr',
	maintenanceMode: false
};

export const DEFAULT_FEDERATION_SETTINGS: InstanceFederationSettings = {
	enabled: true,
	feedCacheStrategy: 'memory',
	feedCacheTtlSeconds: 120,
	directorySyncIntervalMinutes: 15,
	remoteFetchTimeoutMs: 3000,
	mediaCacheMaxBytes: 512 * 1024 * 1024, // 512 Mo
	mediaCacheTtlHours: 24
};
