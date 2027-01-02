<!--
  @component AdminPrivacySettings
  @domain admin
  @description Gestion des paramètres de confidentialité, du mode d'instance (Public vs Privé) et des règles d'inscription.
  @responsibilities
    - Permettre la bascule du statut de l'instance avec confirmation explicite.
    - Configurer la visibilité par défaut des publications et stories.
    - Configurer les politiques d'inscription et de confidentialité par défaut des profils.
-->
<script lang="ts">
	import { enhance } from '$app/forms';
	import type { InstancePrivacySettings } from '#lib/types/index.ts';
	import { t } from '#lib/i18n/index.ts';

	interface Props {
		/** Paramètres de confidentialité actuels de l'instance */
		privacySettings: InstancePrivacySettings;
	}

	let { privacySettings }: Props = $props();

	let isSaving = $state(false);

	let isPublic = $derived(privacySettings.isPublicInstance);
	// svelte-ignore state_referenced_locally
	let defaultPostVisibility = $state(privacySettings.defaultPostVisibility);
	// svelte-ignore state_referenced_locally
	let defaultStoryVisibility = $state(privacySettings.defaultStoryVisibility);
	// svelte-ignore state_referenced_locally
	let defaultRequireFollowRequest = $state(privacySettings.defaultRequireFollowRequest ?? false);
	// svelte-ignore state_referenced_locally
	let defaultRequireMessageApproval = $state(
		privacySettings.defaultRequireMessageApproval ?? false
	);
	// svelte-ignore state_referenced_locally
	let defaultShowFollowers = $state(privacySettings.defaultShowFollowers ?? true);
	// svelte-ignore state_referenced_locally
	let defaultShowFollowing = $state(privacySettings.defaultShowFollowing ?? true);

	$effect(() => {
		defaultPostVisibility = privacySettings.defaultPostVisibility;
		defaultStoryVisibility = privacySettings.defaultStoryVisibility;
		defaultRequireFollowRequest = privacySettings.defaultRequireFollowRequest ?? false;
		defaultRequireMessageApproval = privacySettings.defaultRequireMessageApproval ?? false;
		defaultShowFollowers = privacySettings.defaultShowFollowers ?? true;
		defaultShowFollowing = privacySettings.defaultShowFollowing ?? true;
	});
</script>

<div class="settings-card">
	<div class="card-header">
		<h2 class="card-title">{t('admin.privacy.policiesCardTitle')}</h2>
		<p class="card-description">
			{t('admin.privacy.policiesCardDesc')}
		</p>
	</div>

	<form
		method="POST"
		action="?/savePrivacy"
		{@attach enhance(() => {
			isSaving = true;
			return async ({ update }) => {
				await update({ reset: false });
				isSaving = false;
			};
		})}
		class="settings-form"
	>
		<div class="form-grid">
			<div class="form-group">
				<label for="defaultPostVisibility" class="form-label">
					{t('admin.privacy.defaultPostVisLabel')}
				</label>
				<select
					id="defaultPostVisibility"
					name="defaultPostVisibility"
					class="form-select"
					bind:value={defaultPostVisibility}
				>
					{#if isPublic}
						<option value="public">{t('admin.privacy.visPublic')}</option>
					{/if}
					<option value="network">{t('admin.privacy.visNetwork')}</option>
					<option value="followers">{t('admin.privacy.visFollowers')}</option>
					<option value="private">{t('admin.privacy.visPrivate')}</option>
				</select>
				<span class="field-hint">
					{isPublic
						? t('admin.privacy.defaultPostVisHintPublic')
						: t('admin.privacy.defaultPostVisHintPrivate')}
				</span>
			</div>

			<div class="form-group">
				<label for="defaultStoryVisibility" class="form-label">
					{t('admin.privacy.defaultStoryVisLabel')}
				</label>
				<select
					id="defaultStoryVisibility"
					name="defaultStoryVisibility"
					class="form-select"
					bind:value={defaultStoryVisibility}
				>
					{#if isPublic}
						<option value="public">{t('admin.privacy.visPublic')}</option>
					{/if}
					<option value="network">{t('admin.privacy.visNetwork')}</option>
					<option value="followers">{t('admin.privacy.visFollowers')}</option>
					<option value="private">{t('admin.privacy.visPrivate')}</option>
				</select>
				<span class="field-hint">{t('admin.privacy.defaultStoryVisHint')}</span>
			</div>
		</div>

		<div class="sub-section">
			<h3 class="sub-section-title">{t('admin.privacy.profileDefaultsTitle')}</h3>
			<p class="sub-section-desc">
				{t('admin.privacy.profileDefaultsDesc')}
			</p>

			<div class="checkboxes-section">
				<label class="checkbox-label">
					<input
						type="checkbox"
						name="defaultRequireFollowRequest"
						bind:checked={defaultRequireFollowRequest}
					/>
					<div class="checkbox-text">
						<strong>{t('admin.privacy.followApprovalTitle')}</strong>
						<span>{t('admin.privacy.followApprovalDesc')}</span>
					</div>
				</label>

				<label class="checkbox-label">
					<input
						type="checkbox"
						name="defaultRequireMessageApproval"
						bind:checked={defaultRequireMessageApproval}
					/>
					<div class="checkbox-text">
						<strong>{t('admin.privacy.messageApprovalTitle')}</strong>
						<span>
							{t('admin.privacy.messageApprovalDesc')}
						</span>
					</div>
				</label>

				<label class="checkbox-label">
					<input type="checkbox" name="defaultShowFollowers" bind:checked={defaultShowFollowers} />
					<div class="checkbox-text">
						<strong>{t('admin.privacy.showFollowersTitle')}</strong>
						<span>{t('admin.privacy.showFollowersDesc')}</span>
					</div>
				</label>

				<label class="checkbox-label">
					<input type="checkbox" name="defaultShowFollowing" bind:checked={defaultShowFollowing} />
					<div class="checkbox-text">
						<strong>{t('admin.privacy.showFollowingTitle')}</strong>
						<span>{t('admin.privacy.showFollowingDesc')}</span>
					</div>
				</label>
			</div>
		</div>

		<div class="policy-note">
			<strong>{t('admin.privacy.policyNoteTitle')}</strong>
			<p>
				{t('admin.privacy.policyNoteDesc')}
			</p>
		</div>

		<div class="form-actions">
			<button type="submit" class="btn-save" disabled={isSaving}>
				{isSaving ? t('admin.privacy.saving') : t('admin.privacy.saveButton')}
			</button>
		</div>
	</form>
</div>

<style>
	.settings-form {
		gap: 20px;
	}

	.checkboxes-section {
		display: flex;
		flex-direction: column;
		gap: 14px;
	}

	.checkbox-label {
		display: flex;
		align-items: flex-start;
		gap: 12px;
		cursor: pointer;
	}

	.checkbox-label input[type='checkbox'] {
		margin-top: 3px;
		cursor: pointer;
		width: 16px;
		height: 16px;
	}

	.checkbox-text {
		display: flex;
		flex-direction: column;
		gap: 2px;
	}

	.checkbox-text strong {
		font-size: 0.9rem;
		color: var(--text-primary);
	}

	.checkbox-text span {
		font-size: 0.82rem;
		color: var(--text-muted);
	}

	.policy-note {
		padding: 14px 16px;
		background: var(--bg-subtle);
		border: 1px solid var(--border-default);
		border-radius: var(--radius-md);
		display: flex;
		flex-direction: column;
		gap: 4px;
	}

	.policy-note strong {
		font-size: 0.9rem;
		color: var(--text-primary);
	}

	.policy-note p {
		margin: 0;
		font-size: 0.84rem;
		color: var(--text-muted);
		line-height: 1.4;
	}
</style>
