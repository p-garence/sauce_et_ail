<!--
  @component SetupNotificationsStep
  @domain setup
  @description Étape 4 de l'onboarding : configuration des notifications sur l'appareil
  (invitation à installer l'app via le wiki sur mobile non installé, ou toggle push désactivé par défaut).
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import SettingsToggle from '#lib/components/settings/ui/SettingsToggle.svelte';
	import Icon from '#lib/components/ui/Icon.svelte';
	import { t } from '#lib/i18n/index.ts';
	import { getWikiUrl } from '#lib/utils/wiki.ts';
	import {
		getPushSubscriptionState,
		isIosNeedsInstall,
		isMobileNeedsInstall,
		isPushSupported,
		subscribeToPush,
		unsubscribeFromPush
	} from '#lib/client/api/pushNotifications.ts';

	interface Props {
		onPrev: () => void;
		onNext: () => void;
	}

	let { onPrev, onNext }: Props = $props();

	const installWikiUrl = getWikiUrl('utilisation/installer-telephone/');

	let pushSupported = $state(isPushSupported());
	let mobileNeedsInstall = $state(isMobileNeedsInstall() || isIosNeedsInstall());
	let pushPermission = $state<NotificationPermission>('default');
	let pushSubscribed = $state(false);
	let isTogglingPush = $state(false);
	let pushFeedback = $state<{ type: 'success' | 'error' | 'info'; message: string } | null>(null);

	onMount(async () => {
		const pushState = await getPushSubscriptionState();
		pushSupported = pushState.isSupported;
		mobileNeedsInstall = pushState.isMobileNeedsInstall || pushState.isIosNeedsInstall;
		pushPermission = pushState.permission;
		pushSubscribed = pushState.isSubscribed;
	});

	async function handlePushToggle(e: Event) {
		const input = e.currentTarget as HTMLInputElement | null;
		if (isTogglingPush) {
			if (input) input.checked = pushSubscribed;
			return;
		}
		isTogglingPush = true;
		pushFeedback = null;

		try {
			if (pushSubscribed) {
				const res = await unsubscribeFromPush();
				if (res.success) {
					pushSubscribed = false;
					pushFeedback = {
						type: 'info',
						message: res.message || t('auth.setup.pushDisabledFeedback')
					};
				} else {
					if (input) input.checked = pushSubscribed;
					pushFeedback = {
						type: 'error',
						message: res.message || t('auth.setup.pushDisableError')
					};
				}
			} else {
				const res = await subscribeToPush();
				if (typeof Notification !== 'undefined') {
					pushPermission = Notification.permission;
				}
				if (res.success) {
					pushSubscribed = true;
					pushPermission = 'granted';
					pushFeedback = {
						type: 'success',
						message: res.message || t('auth.setup.pushEnabledFeedback')
					};
				} else {
					if (input) input.checked = pushSubscribed;
					pushFeedback = {
						type: 'error',
						message: res.message || t('auth.setup.pushEnableError')
					};
				}
			}
		} finally {
			isTogglingPush = false;
		}
	}
</script>

<div class="step-content">
	<h2 class="title">{t('auth.setup.notificationsTitle')}</h2>
	<p class="subtitle">{t('auth.setup.notificationsSubtitle')}</p>

	<div class="notification-setup-box">
		{#if pushFeedback}
			<div
				class={[
					'alert-box',
					'mini',
					{
						error: pushFeedback.type === 'error',
						success: pushFeedback.type === 'success',
						info: pushFeedback.type === 'info'
					}
				]}
			>
				{pushFeedback.message}
			</div>
		{/if}

		{#if mobileNeedsInstall}
			<div class="install-prompt-box">
				<div class="install-icon" aria-hidden="true">
					<Icon name="nav.notifications" size={22} />
				</div>
				<div class="install-content">
					<strong>{t('auth.setup.installAppTitle')}</strong>
					<p>{t('auth.setup.installAppBody')}</p>
					<!-- eslint-disable svelte/no-navigation-without-resolve -->
					<a
						href={installWikiUrl}
						target="_blank"
						rel="noopener noreferrer"
						class="install-wiki-link"
					>
						{t('auth.setup.installWikiLink')} ↗
					</a>
					<!-- eslint-enable svelte/no-navigation-without-resolve -->
					<p class="install-later-note">{t('auth.setup.installLaterNote')}</p>
				</div>
			</div>
		{:else if !pushSupported}
			<div class="push-unsupported-note">
				{t('auth.setup.pushUnsupported')}
			</div>
		{:else if pushPermission === 'denied'}
			<div class="alert-box error mini">
				{t('auth.setup.pushDenied')}
			</div>
		{:else}
			<SettingsToggle
				title={t('auth.setup.pushDeviceTitle')}
				description={pushSubscribed
					? t('auth.setup.pushDeviceEnabledDesc')
					: t('auth.setup.pushDeviceDisabledDesc')}
				checked={pushSubscribed}
				onchange={handlePushToggle}
			/>
		{/if}
	</div>

	<div class="actions space-between" style="width: 100%; margin-top: 28px;">
		<button type="button" class="btn-secondary" onclick={onPrev}>{t('auth.setup.back')}</button>
		<button type="button" class="btn-primary" onclick={onNext}>{t('auth.setup.next')}</button>
	</div>
</div>

<style>
	.subtitle {
		margin: -4px 0 20px;
		font-size: 0.9rem;
		color: var(--text-muted);
		line-height: 1.45;
	}

	.notification-setup-box {
		padding: 16px;
		background: var(--bg-page);
		border: 1px solid var(--border-default);
		border-radius: var(--radius-md);
		text-align: left;
	}

	.push-unsupported-note {
		font-size: 0.85rem;
		color: var(--text-faint);
		text-align: center;
		padding: 4px 0;
	}

	.install-prompt-box {
		display: flex;
		align-items: flex-start;
		gap: 12px;
	}

	.install-icon {
		flex-shrink: 0;
		width: 38px;
		height: 38px;
		border-radius: var(--radius-full);
		background: var(--accent-soft);
		color: var(--accent-text);
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.install-content {
		display: flex;
		flex-direction: column;
		gap: 8px;
	}

	.install-content strong {
		color: var(--text-heading);
		font-size: 0.92rem;
	}

	.install-content p {
		margin: 0;
		color: var(--text-secondary);
		font-size: 0.85rem;
		line-height: 1.45;
	}

	.install-wiki-link {
		display: inline-flex;
		align-items: center;
		align-self: flex-start;
		padding: 8px 14px;
		border-radius: var(--radius-sm);
		background: var(--accent);
		color: var(--text-on-accent);
		text-decoration: none;
		font-size: 0.85rem;
		font-weight: 600;
		transition: background 0.15s;
	}

	.install-wiki-link:hover {
		background: var(--accent-hover);
	}

	.install-later-note {
		font-size: 0.8rem !important;
		color: var(--text-muted) !important;
	}
</style>
