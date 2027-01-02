<!--
  @component AdminInstanceAccessCard
  @domain admin
  @description Carte centrale de gestion du mode d'accès de l'instance (Public vs Privé) avec confirmation explicite.
-->
<script lang="ts">
	import { enhance } from '$app/forms';
	import type { InstancePrivacySettings } from '#lib/types/index.ts';
	import AdminConfirmModal from './AdminConfirmModal.svelte';
	import { t } from '#lib/i18n/index.ts';

	interface Props {
		privacySettings: InstancePrivacySettings;
	}

	let { privacySettings }: Props = $props();

	let showConfirmModal = $state(false);
	let targetMode = $state<'public' | 'private'>('public');
	let isToggling = $state(false);
	let toggleFormEl = $state<HTMLFormElement | null>(null);

	let isPublic = $derived(privacySettings.isPublicInstance);

	function openToggleModal() {
		targetMode = isPublic ? 'private' : 'public';
		showConfirmModal = true;
	}

	function closeToggleModal() {
		showConfirmModal = false;
	}
</script>

<div class="settings-card">
	<div class="card-header">
		<h2 class="card-title">{t('admin.privacy.statusCardTitle')}</h2>
		<p class="card-description">
			{t('admin.privacy.statusCardDesc')}
		</p>
	</div>

	<div class={['status-banner', { 'status-private': !isPublic, 'status-public': isPublic }]}>
		<div class="status-info">
			<span class="status-indicator"></span>
			<div>
				<strong>
					{isPublic ? t('admin.privacy.currentModePublic') : t('admin.privacy.currentModePrivate')}
				</strong>
				<p class="status-hint">
					{isPublic ? t('admin.privacy.hintPublic') : t('admin.privacy.hintPrivate')}
				</p>
			</div>
		</div>

		<button type="button" class="btn-toggle-status" onclick={openToggleModal}>
			{isPublic ? t('admin.privacy.switchToPrivate') : t('admin.privacy.switchToPublic')}
		</button>
	</div>
</div>

<form
	bind:this={toggleFormEl}
	method="POST"
	action="?/toggleInstanceMode"
	{@attach enhance(() => {
		isToggling = true;
		return async ({ update }) => {
			await update();
			isToggling = false;
			showConfirmModal = false;
		};
	})}
	style="display: none;"
>
	<input type="hidden" name="isPublic" value={targetMode === 'public' ? 'true' : 'false'} />
</form>

<AdminConfirmModal
	isOpen={showConfirmModal}
	targetStatus={targetMode}
	loading={isToggling}
	onConfirm={() => {
		toggleFormEl?.requestSubmit();
	}}
	onCancel={closeToggleModal}
/>

<style>
	.status-banner {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 16px 20px;
		border-radius: var(--radius-md);
		border: 1px solid transparent;
		gap: 16px;
		flex-wrap: wrap;
	}

	.status-public {
		background: var(--success-soft);
		border-color: var(--success-border);
	}

	.status-public .status-indicator {
		background: var(--success);
	}

	.status-private {
		background: var(--warning-soft);
		border-color: var(--warning-border);
	}

	.status-private .status-indicator {
		background: var(--warning);
	}

	.status-info {
		display: flex;
		align-items: flex-start;
		gap: 12px;
	}

	.status-indicator {
		width: 12px;
		height: 12px;
		border-radius: 50%;
		margin-top: 4px;
		flex-shrink: 0;
	}

	.status-info strong {
		color: var(--text-primary);
		font-size: 0.95rem;
	}

	.status-hint {
		margin: 4px 0 0 0;
		font-size: 0.88rem;
		color: var(--text-secondary);
	}

	.btn-toggle-status {
		padding: 8px 16px;
		border-radius: var(--radius-sm);
		border: 1px solid var(--border-strong);
		background: var(--bg-surface);
		color: var(--text-primary);
		font-weight: 600;
		font-size: 0.88rem;
		cursor: pointer;
		white-space: nowrap;
	}

	.btn-toggle-status:hover {
		background: var(--bg-subtle);
	}
</style>
