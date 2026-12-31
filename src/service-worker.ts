/// <reference types="@sveltejs/kit" />
/// <reference no-default-lib="true"/>
/// <reference lib="esnext" />
/// <reference lib="webworker" />

const sw = self as unknown as ServiceWorkerGlobalScope;

// 1. Installation immédiate
sw.addEventListener('install', () => {
	sw.skipWaiting();
});

// 2. Activation immédiate et prise de contrôle des clients
sw.addEventListener('activate', (event) => {
	event.waitUntil(sw.clients.claim());
});

// NOTE IMPORTANTE SUR LE CACHE :
// Nous n'interceptons délibérément PAS l'événement 'fetch'.
// Cela évite tout problème de cache bloquant ou de version obsolète lors des déploiements.
// L'application tourne ainsi toujours avec le code serveur et client le plus récent.

interface StoredNotificationData {
	url?: string;
	notificationId?: string;
	entityId?: string;
	type?: string;
	baseTitle?: string;
	locale?: string;
	count?: number;
	items?: string[];
	isGrouped?: boolean;
}

const ACTIVITY_NOTIFICATION_TAG = 'sauce-activity';
const LEGACY_GROUPED_TAG = 'sauce-grouped';
const MAX_PREVIEW_ITEMS = 4;

function isEnglishLocale(locale?: string): boolean {
	return typeof locale === 'string' && locale.toLowerCase().startsWith('en');
}

function formatMoreLabel(hiddenCount: number, locale?: string): string {
	if (isEnglishLocale(locale)) {
		return `+ ${hiddenCount} more`;
	}
	return `+ ${hiddenCount} autre${hiddenCount > 1 ? 's' : ''}`;
}

function formatGroupedActivityTitle(totalCount: number, locale?: string): string {
	if (isEnglishLocale(locale)) {
		return `${totalCount} new notifications`;
	}
	return `${totalCount} nouvelles notifications`;
}

async function syncAppBadgeWithActiveNotifications(): Promise<void> {
	const nav = sw.navigator as unknown as {
		setAppBadge?: (count?: number) => Promise<void>;
		clearAppBadge?: () => Promise<void>;
	};
	if (!nav.setAppBadge && !nav.clearAppBadge) return;

	try {
		const active = await sw.registration.getNotifications();
		if (active.length === 0) {
			await nav.clearAppBadge?.();
			return;
		}
		let total = 0;
		for (const n of active) {
			const d = (n.data || {}) as StoredNotificationData;
			total += typeof d.count === 'number' && d.count > 0 ? d.count : 1;
		}
		await nav.setAppBadge?.(total);
	} catch {
		// Ignorer si App Badging non supporté sur cet OS/navigateur
	}
}

function formatStackedBody(items: string[], totalCount: number, locale?: string): string {
	const recent = items.slice(-MAX_PREVIEW_ITEMS);
	const hiddenCount = Math.max(0, totalCount - recent.length);
	return hiddenCount > 0
		? `${recent.join('\n')}\n${formatMoreLabel(hiddenCount, locale)}`
		: recent.join('\n');
}

// 3. Réception de notifications Web Push
sw.addEventListener('push', (event) => {
	const pushData = event.data;
	if (!pushData) return;

	event.waitUntil(
		(async () => {
			const clientList = await sw.clients.matchAll({ type: 'window', includeUncontrolled: true });
			const isAppFocused = clientList.some((client) => client.focused);

			// RÈGLE : Pas de bannière push OS si l'utilisateur est déjà actif sur l'application.
			// L'interface in-app (BottomBar, pastille cloche, chat) prend le relais en direct.
			if (isAppFocused) {
				return;
			}

			let payload: {
				title?: string;
				body?: string;
				icon?: string;
				badge?: string;
				url?: string;
				tag?: string;
				data?: Record<string, unknown>;
			};

			try {
				payload = pushData.json();
			} catch {
				payload = { body: pushData.text() };
			}

			const title = payload.title || 'Sauce et Ail';
			const body = payload.body || '';
			const icon = payload.icon || '/icon-192.png';
			const badge = payload.badge || '/icon-192.png';
			const notifType = typeof payload.data?.type === 'string' ? payload.data.type : undefined;
			const entityId =
				typeof payload.data?.entityId === 'string' ? payload.data.entityId : undefined;
			const notificationId =
				typeof payload.data?.notificationId === 'string' ? payload.data.notificationId : undefined;
			const locale = typeof payload.data?.locale === 'string' ? payload.data.locale : undefined;

			// Nettoyer une éventuelle ancienne notification héritée du tag global legacy
			const legacyNotifs = await sw.registration.getNotifications({ tag: LEGACY_GROUPED_TAG });
			for (const old of legacyNotifs) {
				old.close();
			}

			// =========================================================================
			// CAS A : MESSAGE DE CONVERSATION -> 1 fil dédié par conversation (chat-<id>)
			// =========================================================================
			const isChatMessage =
				notifType === 'message' && Boolean(payload.tag?.startsWith('chat-') || entityId);

			if (isChatMessage) {
				const chatTag = payload.tag?.startsWith('chat-') ? payload.tag : `chat-${entityId}`;
				const existingForChat = await sw.registration.getNotifications({ tag: chatTag });

				let count = 1;
				const items: string[] = [];
				for (const prev of existingForChat) {
					const d = (prev.data || {}) as StoredNotificationData;
					count += typeof d.count === 'number' && d.count > 0 ? d.count : 1;
					if (Array.isArray(d.items) && d.items.length > 0) {
						items.push(...d.items);
					} else if (prev.body) {
						items.push(prev.body);
					}
				}

				if (body) {
					items.push(body);
				}

				const displayTitle = count > 1 ? `${title} (${count})` : title;
				const displayBody = count > 1 ? formatStackedBody(items, count, locale) : body;

				const chatOptions: NotificationOptions & { renotify?: boolean } = {
					body: displayBody,
					icon,
					badge,
					tag: chatTag,
					renotify: true,
					data: {
						url: payload.url || (entityId ? `/chat/${entityId}` : '/chat'),
						entityId,
						type: 'message',
						baseTitle: title,
						locale,
						count,
						items: items.slice(-MAX_PREVIEW_ITEMS),
						isGrouped: count > 1
					} satisfies StoredNotificationData
				};

				await sw.registration.showNotification(displayTitle, chatOptions);
				await syncAppBadgeWithActiveNotifications();
				return;
			}

			// =========================================================================
			// CAS B : ACTIVITÉ SOCIALE (likes, commentaires, abonnements, mentions...)
			// Regroupée dans un fil dédié `sauce-activity` sans toucher aux conversations.
			// =========================================================================
			const existingActivity = await sw.registration.getNotifications({
				tag: ACTIVITY_NOTIFICATION_TAG
			});
			const incomingPreview = body ? `${title} : ${body}` : title;

			if (existingActivity.length === 0) {
				const singleOptions: NotificationOptions & { renotify?: boolean } = {
					body,
					icon,
					badge,
					tag: ACTIVITY_NOTIFICATION_TAG,
					renotify: true,
					data: {
						url: payload.url || '/flux',
						notificationId,
						entityId,
						type: notifType,
						locale,
						count: 1,
						items: [incomingPreview],
						isGrouped: false
					} satisfies StoredNotificationData
				};

				await sw.registration.showNotification(title, singleOptions);
				await syncAppBadgeWithActiveNotifications();
				return;
			}

			let totalCount = 1;
			const previews: string[] = [];
			for (const prev of existingActivity) {
				const d = (prev.data || {}) as StoredNotificationData;
				totalCount += typeof d.count === 'number' && d.count > 0 ? d.count : 1;
				if (Array.isArray(d.items) && d.items.length > 0) {
					previews.push(...d.items);
				} else {
					previews.push(prev.body ? `${prev.title} : ${prev.body}` : prev.title);
				}
			}
			previews.push(incomingPreview);

			const activityOptions: NotificationOptions & { renotify?: boolean } = {
				body: formatStackedBody(previews, totalCount, locale),
				icon: badge,
				badge,
				tag: ACTIVITY_NOTIFICATION_TAG,
				renotify: true,
				data: {
					url: '/flux?openNotifs=1',
					locale,
					count: totalCount,
					items: previews.slice(-MAX_PREVIEW_ITEMS),
					isGrouped: true
				} satisfies StoredNotificationData
			};

			await sw.registration.showNotification(
				formatGroupedActivityTitle(totalCount, locale),
				activityOptions
			);
			await syncAppBadgeWithActiveNotifications();
		})()
	);
});

// 4. Messages envoyés par l'application pour nettoyer proprement la barre de notifications OS
sw.addEventListener('message', (event) => {
	const msg = event.data as { type?: string; chatId?: string } | null;
	if (!msg?.type) return;

	if (msg.type === 'CLEAR_CHAT_NOTIFICATIONS' && typeof msg.chatId === 'string' && msg.chatId) {
		event.waitUntil(
			(async () => {
				const notifs = await sw.registration.getNotifications({ tag: `chat-${msg.chatId}` });
				for (const n of notifs) n.close();
				await syncAppBadgeWithActiveNotifications();
			})()
		);
		return;
	}

	if (msg.type === 'CLEAR_ACTIVITY_NOTIFICATIONS') {
		event.waitUntil(
			(async () => {
				const [activityNotifs, legacyNotifs] = await Promise.all([
					sw.registration.getNotifications({ tag: ACTIVITY_NOTIFICATION_TAG }),
					sw.registration.getNotifications({ tag: LEGACY_GROUPED_TAG })
				]);
				for (const n of [...activityNotifs, ...legacyNotifs]) n.close();
				await syncAppBadgeWithActiveNotifications();
			})()
		);
		return;
	}

	if (msg.type === 'CLEAR_ALL_NOTIFICATIONS') {
		event.waitUntil(
			(async () => {
				const allNotifs = await sw.registration.getNotifications();
				for (const n of allNotifs) n.close();
				await syncAppBadgeWithActiveNotifications();
			})()
		);
	}
});

// 5. Clic sur la notification
sw.addEventListener('notificationclick', (event) => {
	const clickedTag = event.notification.tag;
	event.notification.close();

	const notifData = (event.notification.data || {}) as StoredNotificationData;
	const rawUrl = notifData.url || '/';
	const targetUrl = new URL(rawUrl, sw.location.origin).href;
	const notificationId = notifData.notificationId;

	// Fermer aussi toute notification résiduelle du même tag et recalculer le badge OS
	const cleanupPromise = (async () => {
		if (clickedTag) {
			const sameTag = await sw.registration.getNotifications({ tag: clickedTag });
			for (const n of sameTag) n.close();
		}
		await syncAppBadgeWithActiveNotifications();
	})();

	// Lancer l'accusé de lecture en parallèle sans bloquer focus()/openWindow()
	// (sur mobile, un await réseau avant openWindow peut faire expirer le user-gesture PWA).
	const markReadPromise = notificationId
		? fetch(`/api/notifications/read?id=${encodeURIComponent(notificationId)}`, {
				method: 'POST'
			}).catch(() => {
				// Ignorer en mode hors ligne
			})
		: Promise.resolve();

	const openOrFocusPromise = (async () => {
		const clientList = await sw.clients.matchAll({ type: 'window', includeUncontrolled: true });
		const messagePayload = {
			type: 'NOTIFICATION_CLICK',
			url: targetUrl,
			rawUrl,
			notificationId,
			entityId: notifData.entityId
		};

		// Normalisation d'URL pour comparaison robuste (sans trailing slash ni hash)
		const normalize = (u: string) => u.split('#')[0].replace(/\/+$/, '');
		const targetNorm = normalize(targetUrl);

		// 1. Si une fenêtre est déjà exactement sur l'URL cible, on lui donne le focus et on lui signale le clic
		for (const client of clientList) {
			if (normalize(client.url) === targetNorm && 'focus' in client) {
				client.postMessage(messagePayload);
				return client.focus();
			}
		}

		// 2. Si une fenêtre de l'appli (ex: PWA installée ou onglet) est ouverte,
		// on lui transmet l'événement pour naviguer en interne via SvelteKit (goto) et on lui donne le focus.
		// Cela évite un client.navigate() brutal qui détruit le contexte PWA sous Firefox Mobile.
		for (const client of clientList) {
			if (client.url.startsWith(sw.location.origin) && 'focus' in client) {
				client.postMessage(messagePayload);
				return client.focus();
			}
		}

		// 3. Sinon, aucune fenêtre n'est ouverte, on en ouvre une avec l'URL absolue
		if (sw.clients.openWindow) {
			return sw.clients.openWindow(targetUrl);
		}
	})();

	event.waitUntil(Promise.all([openOrFocusPromise, markReadPromise, cleanupPromise]));
});
