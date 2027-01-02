/**
 * @module routes/admin/defaults/+page.server
 * @description Contrôleur serveur pour les valeurs par défaut attribuées aux nouveaux membres
 * (flux, groupes, invitations, quota de stockage et confidentialité initiale).
 */

import { fail } from '@sveltejs/kit';
import type { PageServerLoad, Actions } from './$types';
import { assertAdmin, assertOwner } from '#lib/server/admin.ts';
import {
	getInstanceSettings,
	updateInstanceSettingsSection
} from '#lib/server/instance/instanceSettings.ts';
import { DEFAULT_CONTENT_DEFAULTS_RAW } from '#lib/instanceDefaults.ts';
import {
	VALID_FEED_SORT_MODES,
	VALID_FEED_SOURCES,
	VALID_FEED_TIME_WINDOWS
} from '#lib/constants.ts';
import type {
	FeedSortMode,
	FeedSource,
	FeedTimeWindow,
	InstanceContentDefaults,
	InstanceMediaSettings,
	InstancePrivacySettings
} from '#lib/types/index.ts';

export const load: PageServerLoad = async ({ locals }) => {
	assertAdmin(locals.user);
	const instanceSettings = await getInstanceSettings();

	return {
		instanceSettings
	};
};

export const actions: Actions = {
	saveDefaults: async ({ request, locals }) => {
		assertAdmin(locals.user);
		const form = await request.formData();

		try {
			const current = (await getInstanceSettings()).contentDefaults;

			const rawInvites = form.get('defaultMaxInvites');
			const defaultMaxInvites =
				rawInvites !== null && rawInvites !== ''
					? Math.max(
							0,
							Math.min(500, parseInt(rawInvites as string, 10) || current.defaultMaxInvites)
						)
					: current.defaultMaxInvites;

			let defaultGroups = current.defaultGroups;
			const groupsJson = form.get('groupsJson') as string;
			if (groupsJson) {
				try {
					const parsed = JSON.parse(groupsJson);
					if (Array.isArray(parsed) && parsed.length > 0) {
						defaultGroups = parsed
							.filter((g) => g && typeof g.name === 'string' && g.name.trim().length > 0)
							.map((g) => ({
								name: g.name.trim(),
								color:
									typeof g.color === 'string' && /^#[0-9a-fA-F]{6}$/.test(g.color)
										? g.color
										: '#10b981'
							}));
					}
				} catch {
					// Conservation de defaultGroups existants
				}
			}

			let defaultFeeds = current.defaultFeeds;
			const feedsJson = form.get('feedsJson') as string;
			if (feedsJson) {
				try {
					const parsed = JSON.parse(feedsJson);
					if (Array.isArray(parsed) && parsed.length > 0) {
						defaultFeeds = parsed
							.filter((f) => f && typeof f.name === 'string' && f.name.trim().length > 0)
							.map((f) => ({
								name: f.name.trim(),
								source: (VALID_FEED_SOURCES as readonly string[]).includes(f.source)
									? (f.source as FeedSource)
									: 'public',
								sortMode: (VALID_FEED_SORT_MODES as readonly string[]).includes(f.sortMode)
									? (f.sortMode as FeedSortMode)
									: 'chrono',
								timeWindow: (VALID_FEED_TIME_WINDOWS as readonly string[]).includes(f.timeWindow)
									? (f.timeWindow as FeedTimeWindow)
									: 'all'
							}));
					}
				} catch {
					// Conservation de defaultFeeds existants
				}
			}

			const newDefaults: InstanceContentDefaults = {
				defaultGroups:
					defaultGroups.length > 0
						? defaultGroups
						: DEFAULT_CONTENT_DEFAULTS_RAW.defaultGroups.map((g) => ({ ...g })),
				defaultFeeds:
					defaultFeeds.length > 0
						? defaultFeeds
						: DEFAULT_CONTENT_DEFAULTS_RAW.defaultFeeds.map((f) => ({ ...f })),
				defaultMaxInvites
			};

			await updateInstanceSettingsSection('contentDefaults', newDefaults);
			return { success: true, message: 'Flux, groupes et invitations par défaut enregistrés.' };
		} catch (err) {
			console.error('Erreur saveDefaults:', err);
			return fail(400, { message: 'Impossible d’enregistrer les valeurs par défaut.' });
		}
	},

	saveDefaultQuota: async ({ request, locals }) => {
		assertOwner(locals.user);
		const form = await request.formData();

		try {
			const current = (await getInstanceSettings()).mediaSettings;
			const rawQuota = form.get('defaultStorageQuotaGb');
			const quotaGb = rawQuota !== null && rawQuota !== '' ? parseFloat(rawQuota as string) : NaN;
			const defaultStorageQuotaBytes =
				!Number.isNaN(quotaGb) && quotaGb > 0
					? Math.round(quotaGb * 1024 * 1024 * 1024)
					: current.defaultStorageQuotaBytes;

			const newMedia: InstanceMediaSettings = {
				...current,
				defaultStorageQuotaBytes
			};

			await updateInstanceSettingsSection('mediaSettings', newMedia);
			return { success: true, message: 'Quota de stockage par défaut enregistré.' };
		} catch (err) {
			console.error('Erreur saveDefaultQuota:', err);
			return fail(400, { message: 'Impossible d’enregistrer le quota par défaut.' });
		}
	},

	savePrivacy: async ({ request, locals }) => {
		assertOwner(locals.user);
		const form = await request.formData();

		try {
			const current = (await getInstanceSettings()).privacySettings;
			const defaultPostVis = form.get('defaultPostVisibility') as string;
			const defaultStoryVis = form.get('defaultStoryVisibility') as string;

			const allowedVis: Array<'public' | 'network' | 'followers' | 'private'> =
				current.isPublicInstance
					? ['public', 'network', 'followers', 'private']
					: ['network', 'followers', 'private'];

			const newPrivacy: InstancePrivacySettings = {
				...current,
				defaultPostVisibility: (allowedVis as string[]).includes(defaultPostVis)
					? (defaultPostVis as 'public' | 'network' | 'followers' | 'private')
					: current.isPublicInstance
						? 'public'
						: 'followers',
				defaultStoryVisibility: (allowedVis as string[]).includes(defaultStoryVis)
					? (defaultStoryVis as 'public' | 'network' | 'followers' | 'private')
					: current.isPublicInstance
						? 'public'
						: 'followers',
				defaultRequireFollowRequest: form.get('defaultRequireFollowRequest') === 'on',
				defaultRequireMessageApproval: form.get('defaultRequireMessageApproval') === 'on',
				defaultShowFollowers: form.get('defaultShowFollowers') === 'on',
				defaultShowFollowing: form.get('defaultShowFollowing') === 'on'
			};

			await updateInstanceSettingsSection('privacySettings', newPrivacy);
			return { success: true, message: 'Confidentialité par défaut enregistrée.' };
		} catch (err) {
			console.error('Erreur savePrivacy:', err);
			return fail(400, { message: 'Impossible d’enregistrer la confidentialité par défaut.' });
		}
	}
};
