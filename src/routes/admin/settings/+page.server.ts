/**
 * @module routes/admin/settings/+page.server
 * @description Contrôleur serveur pour la configuration de l'instance :
 * mode public/privé, identité, paramètres médias et réglages avancés (performances).
 */

import { fail } from '@sveltejs/kit';
import type { PageServerLoad, Actions } from './$types';
import { assertAdmin, assertOwner } from '#lib/server/admin.ts';
import {
	getInstanceSettings,
	updateInstanceSettingsSection,
	setInstancePublicStatus
} from '#lib/server/instance/instanceSettings.ts';
import { DEFAULT_PERFORMANCE_SETTINGS } from '#lib/instanceDefaults.ts';
import { removeInstanceIcon, saveInstanceIcon } from '#lib/server/instance/instanceIcon.ts';
import { normalizeInstanceDefaultLocale } from '#lib/i18n/config.ts';
import type { InstancePerformanceSettings, InstanceMediaSettings } from '#lib/types/index.ts';

export const load: PageServerLoad = async ({ locals }) => {
	assertAdmin(locals.user);
	const instanceSettings = await getInstanceSettings();

	return {
		instanceSettings
	};
};

export const actions: Actions = {
	saveGeneral: async ({ request, locals }) => {
		assertAdmin(locals.user);
		const form = await request.formData();

		try {
			const current = (await getInstanceSettings()).generalSettings;
			const instanceName = ((form.get('instanceName') as string) || '').trim();
			const instanceDescription = ((form.get('instanceDescription') as string) || '').trim();
			const instanceRules = ((form.get('instanceRules') as string) || '').trim();
			const defaultLocale = normalizeInstanceDefaultLocale(
				(form.get('defaultLocale') as string) || current.defaultLocale
			);
			const shouldRemoveIcon = form.get('removeInstanceIcon') === 'true';
			const iconFile = form.get('instanceIcon');

			if (instanceName.length < 2 || instanceName.length > 80) {
				return fail(400, {
					message: "Le nom de l'instance doit contenir entre 2 et 80 caractères."
				});
			}

			let instanceIconUrl = current.instanceIconUrl ?? null;
			if (shouldRemoveIcon) {
				await removeInstanceIcon();
				instanceIconUrl = null;
			} else if (iconFile instanceof File && iconFile.size > 0) {
				instanceIconUrl = await saveInstanceIcon(iconFile);
			}

			await updateInstanceSettingsSection('generalSettings', {
				...current,
				instanceName,
				instanceDescription: instanceDescription.slice(0, 300),
				instanceRules: instanceRules.slice(0, 8000),
				defaultLocale,
				instanceIconUrl
			});

			return { success: true, message: "Identité de l'instance enregistrée." };
		} catch (err) {
			console.error('Erreur saveGeneral:', err);
			const message =
				err instanceof Error ? err.message : "Impossible d'enregistrer l'identité de l'instance.";
			return fail(400, { message });
		}
	},

	savePerformance: async ({ request, locals }) => {
		assertOwner(locals.user);
		const form = await request.formData();

		try {
			const current = (await getInstanceSettings()).performanceSettings;

			const parseNum = (key: string, min: number, max: number, fallback: number) => {
				const raw = form.get(key);
				if (raw === null || raw === '') return fallback;
				const val = parseInt(raw as string, 10);
				return Number.isNaN(val) ? fallback : Math.max(min, Math.min(max, val));
			};

			const newPerformance: InstancePerformanceSettings = {
				postsPerScroll: parseNum('postsPerScroll', 1, 50, current.postsPerScroll),
				postsPerGrid: parseNum('postsPerGrid', 1, 50, current.postsPerGrid),
				trendingTagsLimit: parseNum('trendingTagsLimit', 1, 50, current.trendingTagsLimit),
				messagesPerChat: parseNum('messagesPerChat', 5, 100, current.messagesPerChat),
				notificationsPerLoad: parseNum('notificationsPerLoad', 5, 50, current.notificationsPerLoad),
				commentsPerLoad: parseNum('commentsPerLoad', 1, 50, current.commentsPerLoad),
				usersPerPage: parseNum('usersPerPage', 1, 50, current.usersPerPage),
				adminItemsPerPage: parseNum('adminItemsPerPage', 5, 100, current.adminItemsPerPage),
				maxPostsPerRequest: parseNum('maxPostsPerRequest', 10, 100, current.maxPostsPerRequest),
				maxCommentsPerRequest: parseNum(
					'maxCommentsPerRequest',
					10,
					100,
					current.maxCommentsPerRequest
				),
				maxCommentLength: parseNum('maxCommentLength', 100, 10000, current.maxCommentLength),
				maxUsersSearchLimit: parseNum('maxUsersSearchLimit', 5, 100, current.maxUsersSearchLimit)
			};

			await updateInstanceSettingsSection('performanceSettings', newPerformance);
			return { success: true, message: 'Paramètres de performance enregistrés.' };
		} catch (err) {
			console.error('Erreur savePerformance:', err);
			return fail(400, { message: 'Impossible d’enregistrer les paramètres de performance.' });
		}
	},

	resetPerformance: async ({ locals }) => {
		assertOwner(locals.user);
		try {
			await updateInstanceSettingsSection('performanceSettings', {
				...DEFAULT_PERFORMANCE_SETTINGS
			});
			return {
				success: true,
				message: 'Paramètres de performance réinitialisés aux valeurs par défaut.'
			};
		} catch (err) {
			console.error('Erreur resetPerformance:', err);
			return fail(400, {
				message: 'Impossible de réinitialiser les paramètres de performance.'
			});
		}
	},

	saveMedia: async ({ request, locals }) => {
		assertOwner(locals.user);
		const form = await request.formData();

		try {
			const current = (await getInstanceSettings()).mediaSettings;

			const rawMax = form.get('maxMediaSizeMb');
			const maxMediaSizeMb =
				rawMax !== null && rawMax !== ''
					? Math.max(1, Math.min(5000, parseInt(rawMax as string, 10) || current.maxMediaSizeMb))
					: current.maxMediaSizeMb;

			const rawOrphan = form.get('orphanGracePeriodHours');
			const orphanGracePeriodHours =
				rawOrphan !== null && rawOrphan !== ''
					? Math.max(
							1,
							Math.min(168, parseInt(rawOrphan as string, 10) || current.orphanGracePeriodHours)
						)
					: current.orphanGracePeriodHours;

			const rawStory = form.get('storyDurationHours');
			const storyDurationHours =
				rawStory !== null && rawStory !== ''
					? Math.max(
							1,
							Math.min(168, parseInt(rawStory as string, 10) || current.storyDurationHours)
						)
					: current.storyDurationHours;

			const newMedia: InstanceMediaSettings = {
				...current,
				maxMediaSizeMb,
				orphanGracePeriodHours,
				storyDurationHours,
				instanceStorageQuotaBytes: current.instanceStorageQuotaBytes ?? null
			};

			await updateInstanceSettingsSection('mediaSettings', newMedia);
			return { success: true, message: 'Paramètres multimédias enregistrés.' };
		} catch (err) {
			console.error('Erreur saveMedia:', err);
			return fail(400, { message: 'Impossible d’enregistrer les paramètres multimédias.' });
		}
	},

	toggleInstanceMode: async ({ request, locals }) => {
		assertOwner(locals.user);
		const form = await request.formData();

		try {
			const isPublic = form.get('isPublic') === 'true';
			await setInstancePublicStatus(isPublic);

			return {
				success: true,
				message: isPublic
					? 'L’instance est désormais configurée en mode Public. Les utilisateurs ont été notifiés.'
					: 'L’instance est désormais configurée en mode Privé. Les utilisateurs ont été notifiés.'
			};
		} catch (err) {
			console.error('Erreur toggleInstanceMode:', err);
			return fail(400, { message: 'Impossible de modifier le statut de l’instance.' });
		}
	}
};
