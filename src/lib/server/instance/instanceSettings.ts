/**
 * @module lib/server/instanceSettings
 * @description Service de gestion et de mise en cache des constantes et paramètres dynamiques de l'instance.
 */

import { db } from '#lib/server/db/index.ts';
import { instanceSettings, user as userTable, notifications } from '#lib/server/db/schema/index.ts';
import { eq } from 'drizzle-orm';
import type { InstanceSettingsData } from '#lib/types/index.ts';
import { getOrSetCached, deleteCached } from '#lib/server/cache.ts';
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

export type { InstanceSettingsData };

export const DEFAULT_INSTANCE_SETTINGS: InstanceSettingsData = {
	id: 'default',
	allowedBuiltinIconPacks: [...DEFAULT_ALLOWED_BUILTIN_ICON_PACKS],
	allowedCustomIconSetIds: [],
	allowedCustomIconSets: [],
	defaultIconPack: DEFAULT_ICON_PACK,
	defaultIconSet: null,
	defaultEmojiSets: [],
	performanceSettings: { ...DEFAULT_PERFORMANCE_SETTINGS },
	privacySettings: { ...DEFAULT_PRIVACY_SETTINGS },
	mediaSettings: { ...DEFAULT_MEDIA_SETTINGS },
	contentDefaults: {
		defaultGroups: DEFAULT_CONTENT_DEFAULTS_RAW.defaultGroups.map((g) => ({ ...g })),
		defaultFeeds: DEFAULT_CONTENT_DEFAULTS_RAW.defaultFeeds.map((f) => ({ ...f })),
		defaultMaxInvites: DEFAULT_CONTENT_DEFAULTS_RAW.defaultMaxInvites,
		get defaultGroupName() {
			return this.defaultGroups[0]?.name || 'Amis proches';
		},
		get defaultGroupColor() {
			return this.defaultGroups[0]?.color || '#10b981';
		},
		get defaultFeedConfig() {
			return {
				name: this.defaultFeeds[0]?.name || 'Chronologique',
				source: this.defaultFeeds[0]?.source || 'public',
				groupIds: [],
				excludedGroupIds: [],
				contentTypeFilterMode: 'all',
				contentTypes: [],
				carouselContentTypeFilterMode: 'all',
				carouselContentTypes: [],
				tagFilterMode: 'all',
				includeTags: [],
				sortMode: this.defaultFeeds[0]?.sortMode || 'chrono',
				timeWindow: this.defaultFeeds[0]?.timeWindow || 'all',
				hideSeen: false,
				showStories: true,
				blendFeedAId: null,
				blendFeedBId: null,
				blendRatio: 50
			};
		}
	},
	generalSettings: { ...DEFAULT_GENERAL_SETTINGS },
	federationSettings: { ...DEFAULT_FEDERATION_SETTINGS }
};

const SCHEMA_DEFAULT_INSTANCE_NAME = DEFAULT_GENERAL_SETTINGS.instanceName;

function getEnvInstanceName(): string | null {
	const raw = process.env.INSTANCE_NAME?.trim();
	return raw ? raw : null;
}

function getDefaultInstanceName(): string {
	return getEnvInstanceName() || SCHEMA_DEFAULT_INSTANCE_NAME;
}

const CACHE_KEY = 'instance_settings_default';
const CACHE_TTL_SECONDS = 300; // 5 minutes

/**
 * Récupère la configuration globale de l'instance avec mise en cache mémoire (0.001 ms).
 * En cas d'absence de migration en base, renvoie les valeurs par défaut de manière défensive.
 */
export async function getInstanceSettings(): Promise<InstanceSettingsData> {
	return await getOrSetCached(CACHE_KEY, CACHE_TTL_SECONDS, async () => {
		try {
			const row = await db.query.instanceSettings.findFirst({
				where: eq(instanceSettings.id, 'default')
			});

			if (!row) {
				return {
					...DEFAULT_INSTANCE_SETTINGS,
					generalSettings: {
						...DEFAULT_INSTANCE_SETTINGS.generalSettings,
						instanceName: getDefaultInstanceName()
					}
				};
			}

			return {
				id: row.id,
				allowedBuiltinIconPacks:
					(row.allowedBuiltinIconPacks as string[]) ||
					DEFAULT_INSTANCE_SETTINGS.allowedBuiltinIconPacks,
				allowedCustomIconSetIds: (row.allowedCustomIconSetIds as string[]) || [],
				allowedCustomIconSets: [],
				defaultIconPack: row.defaultIconPack || DEFAULT_INSTANCE_SETTINGS.defaultIconPack,
				defaultIconSet: null,
				defaultEmojiSets: [],
				performanceSettings: {
					...DEFAULT_INSTANCE_SETTINGS.performanceSettings,
					...(row.performanceSettings || {})
				},
				privacySettings: {
					...DEFAULT_INSTANCE_SETTINGS.privacySettings,
					...(row.privacySettings || {})
				},
				mediaSettings: {
					...DEFAULT_INSTANCE_SETTINGS.mediaSettings,
					...(row.mediaSettings || {})
				},
				contentDefaults: (() => {
					// eslint-disable-next-line @typescript-eslint/no-explicit-any
					const raw = (row.contentDefaults as any) || {};
					const defaultGroups =
						Array.isArray(raw.defaultGroups) && raw.defaultGroups.length > 0
							? raw.defaultGroups
							: [
									{
										name: raw.defaultGroupName || 'Amis proches',
										color: raw.defaultGroupColor || '#10b981'
									}
								];
					const defaultFeeds =
						Array.isArray(raw.defaultFeeds) && raw.defaultFeeds.length > 0
							? raw.defaultFeeds
							: [
									{
										name: raw.defaultFeedConfig?.name || 'Chronologique',
										source: raw.defaultFeedConfig?.source || 'public',
										sortMode: raw.defaultFeedConfig?.sortMode || 'chrono',
										timeWindow: raw.defaultFeedConfig?.timeWindow || 'all'
									}
								];
					const defaultMaxInvites =
						typeof raw.defaultMaxInvites === 'number'
							? raw.defaultMaxInvites
							: DEFAULT_INSTANCE_SETTINGS.contentDefaults.defaultMaxInvites;

					return {
						defaultGroups,
						defaultFeeds,
						defaultMaxInvites,
						get defaultGroupName() {
							return defaultGroups[0]?.name || 'Amis proches';
						},
						get defaultGroupColor() {
							return defaultGroups[0]?.color || '#10b981';
						},
						get defaultFeedConfig() {
							return {
								name: defaultFeeds[0]?.name || 'Chronologique',
								source: defaultFeeds[0]?.source || 'public',
								groupIds: [],
								excludedGroupIds: [],
								contentTypeFilterMode: 'all',
								contentTypes: [],
								carouselContentTypeFilterMode: 'all',
								carouselContentTypes: [],
								tagFilterMode: 'all',
								includeTags: [],
								sortMode: defaultFeeds[0]?.sortMode || 'chrono',
								timeWindow: defaultFeeds[0]?.timeWindow || 'all',
								hideSeen: false,
								showStories: true,
								blendFeedAId: null,
								blendFeedBId: null,
								blendRatio: 50
							};
						}
					};
				})(),
				generalSettings: (() => {
					const merged = {
						...DEFAULT_INSTANCE_SETTINGS.generalSettings,
						...(row.generalSettings || {})
					};
					const envName = getEnvInstanceName();
					const dbName = merged.instanceName?.trim();
					if (envName && (!dbName || dbName === SCHEMA_DEFAULT_INSTANCE_NAME)) {
						merged.instanceName = envName;
					}
					return merged;
				})(),
				federationSettings: {
					...DEFAULT_INSTANCE_SETTINGS.federationSettings,
					...(row.federationSettings || {}),
					// La fédération est automatiquement active dès que l'instance est publique, et coupée en mode privé.
					enabled:
						(row.privacySettings?.isPublicInstance ??
							DEFAULT_INSTANCE_SETTINGS.privacySettings.isPublicInstance) !== false
				}
			};
		} catch (e) {
			console.warn(
				'Table instance_settings non disponible ou en cours de migration, utilisation des valeurs par défaut:',
				e
			);
			return DEFAULT_INSTANCE_SETTINGS;
		}
	});
}

/**
 * Invalide le cache local de configuration d'instance.
 */
export function invalidateInstanceSettingsCache() {
	deleteCached(CACHE_KEY);
}

/**
 * Met à jour une section spécifique de la configuration d'instance.
 */
export async function updateInstanceSettingsSection<K extends keyof InstanceSettingsData>(
	section: K,
	data: Partial<InstanceSettingsData[K]>
): Promise<InstanceSettingsData> {
	const current = await getInstanceSettings();

	const merged = {
		...(typeof current[section] === 'object' && current[section] !== null ? current[section] : {}),
		...data
	};

	const updatePayload: Record<string, unknown> = {
		[section]: merged,
		updatedAt: new Date()
	};

	// Détection de la bascule Public / Privé (synchronise automatiquement federationSettings.enabled)
	if (section === 'privacySettings') {
		const oldPublic = current.privacySettings.isPublicInstance;
		const newPublic = (data as Partial<InstanceSettingsData['privacySettings']>).isPublicInstance;
		if (typeof newPublic === 'boolean' && oldPublic !== newPublic) {
			updatePayload.federationSettings = { ...current.federationSettings, enabled: newPublic };
			// Diffuser la notification système à tous les membres
			broadcastInstanceStatusNotification(newPublic).catch((err) =>
				console.error('Erreur diffusion notification statut instance:', err)
			);
		}
	}

	const initialRowPayload: Record<string, unknown> = {
		id: 'default',
		performanceSettings: current.performanceSettings,
		privacySettings: current.privacySettings,
		mediaSettings: current.mediaSettings,
		contentDefaults: current.contentDefaults,
		generalSettings: current.generalSettings,
		federationSettings: current.federationSettings,
		[section]: merged,
		updatedAt: new Date()
	};

	await db
		.insert(instanceSettings)
		// eslint-disable-next-line @typescript-eslint/no-explicit-any
		.values(initialRowPayload as any)
		.onConflictDoUpdate({
			target: instanceSettings.id,
			set: updatePayload
		});

	invalidateInstanceSettingsCache();
	return await getInstanceSettings();
}

/**
 * Définit le statut public ou privé de l'instance et notifie les utilisateurs en cas de changement.
 */
export async function setInstancePublicStatus(isPublic: boolean): Promise<InstanceSettingsData> {
	const current = await getInstanceSettings();
	const updates: Partial<InstanceSettingsData['privacySettings']> = {
		isPublicInstance: isPublic
	};
	if (!isPublic) {
		if (current.privacySettings.defaultPostVisibility === 'public') {
			updates.defaultPostVisibility = 'followers';
		}
		if (current.privacySettings.defaultStoryVisibility === 'public') {
			updates.defaultStoryVisibility = 'followers';
		}
	}
	return await updateInstanceSettingsSection('privacySettings', updates);
}

/**
 * Diffuse une notification système à tous les utilisateurs lors d'un changement de statut de l'instance.
 */
export async function broadcastInstanceStatusNotification(isPublic: boolean) {
	try {
		const users = await db.select({ id: userTable.id }).from(userTable);
		if (users.length === 0) return;

		const title = isPublic
			? "L'instance est de nouveau publique"
			: "L'instance est désormais configurée en mode privé";
		const content = isPublic
			? "Les publications avec visibilité 'Publique' sont de nouveau accessibles aux visiteurs du web."
			: 'Les publications ne sont plus consultables publiquement hors connexion. Seuls les membres enregistrés y ont accès.';

		const notifEntries = users.map((u) => ({
			recipientId: u.id,
			actorId: null,
			type: 'system' as const,
			entityId: null,
			content: `${title} : ${content}`
		}));

		await db.insert(notifications).values(notifEntries);
	} catch (err) {
		console.error('Erreur broadcastInstanceStatusNotification:', err);
	}
}

/**
 * Met à jour la configuration des icônes de l'instance.
 */
export async function updateInstanceIconSettings(data: {
	allowedBuiltinIconPacks: string[];
	defaultIconPack: string;
}) {
	const validBuiltin = data.allowedBuiltinIconPacks.filter(
		(p): p is 'lucide' | 'original' => p === 'lucide' || p === 'original'
	);
	if (validBuiltin.length === 0) {
		throw new Error("Au moins un pack d'icônes intégré doit être activé.");
	}

	const defaultPack = validBuiltin.includes(data.defaultIconPack as 'lucide' | 'original')
		? data.defaultIconPack
		: validBuiltin[0];

	await db
		.insert(instanceSettings)
		.values({
			id: 'default',
			allowedBuiltinIconPacks: validBuiltin,
			defaultIconPack: defaultPack
		})
		.onConflictDoUpdate({
			target: instanceSettings.id,
			set: {
				allowedBuiltinIconPacks: validBuiltin,
				defaultIconPack: defaultPack,
				updatedAt: new Date()
			}
		});

	invalidateInstanceSettingsCache();
	return await getInstanceSettings();
}
