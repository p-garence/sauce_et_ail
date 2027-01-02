/**
 * @module server/db/schema/instanceSettings
 * @description Table des paramètres globaux de l'instance et configurations de sauvegarde.
 */

import { pgTable, varchar, jsonb, timestamp } from 'drizzle-orm/pg-core';
import type {
	InstancePerformanceSettings,
	InstancePrivacySettings,
	InstanceMediaSettings,
	InstanceContentDefaults,
	InstanceGeneralSettings,
	InstanceFederationSettings
} from '#lib/types/index.ts';
import {
	DEFAULT_ALLOWED_BUILTIN_ICON_PACKS,
	DEFAULT_CONTENT_DEFAULTS_RAW,
	DEFAULT_FEDERATION_SETTINGS,
	DEFAULT_GENERAL_SETTINGS,
	DEFAULT_ICON_PACK,
	DEFAULT_MEDIA_SETTINGS,
	DEFAULT_PERFORMANCE_SETTINGS,
	DEFAULT_PRIVACY_SETTINGS
} from '#lib/instanceDefaults.ts';

export const instanceSettings = pgTable('instance_settings', {
	id: varchar('id', { length: 50 }).primaryKey().default('default'),
	allowedBuiltinIconPacks: jsonb('allowed_builtin_icon_packs')
		.$type<string[]>()
		.default(DEFAULT_ALLOWED_BUILTIN_ICON_PACKS)
		.notNull(),
	allowedCustomIconSetIds: jsonb('allowed_custom_icon_set_ids')
		.$type<string[]>()
		.default([])
		.notNull(),
	defaultIconPack: varchar('default_icon_pack', { length: 50 })
		.default(DEFAULT_ICON_PACK)
		.notNull(),
	performanceSettings: jsonb('performance_settings')
		.$type<InstancePerformanceSettings>()
		.default(DEFAULT_PERFORMANCE_SETTINGS),
	privacySettings: jsonb('privacy_settings')
		.$type<InstancePrivacySettings>()
		.default(DEFAULT_PRIVACY_SETTINGS),
	mediaSettings: jsonb('media_settings')
		.$type<InstanceMediaSettings>()
		.default(DEFAULT_MEDIA_SETTINGS),
	contentDefaults: jsonb('content_defaults')
		.$type<InstanceContentDefaults>()
		.default(DEFAULT_CONTENT_DEFAULTS_RAW as InstanceContentDefaults),
	generalSettings: jsonb('general_settings')
		.$type<InstanceGeneralSettings>()
		.default(DEFAULT_GENERAL_SETTINGS),
	federationSettings: jsonb('federation_settings')
		.$type<InstanceFederationSettings>()
		.default(DEFAULT_FEDERATION_SETTINGS),
	updatedAt: timestamp('updated_at')
		.defaultNow()
		.$onUpdate(() => new Date())
		.notNull()
});
