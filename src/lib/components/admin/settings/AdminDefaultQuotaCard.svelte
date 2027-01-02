<!--
  @component AdminDefaultQuotaCard
  @domain admin
  @description Carte de réglage du quota de stockage disque attribué par défaut aux nouveaux membres.
-->
<script lang="ts">
	import { enhance } from '$app/forms';
	import type { InstanceMediaSettings } from '#lib/types/index.ts';
	import { t } from '#lib/i18n/index.ts';

	interface Props {
		mediaSettings: InstanceMediaSettings;
	}

	let { mediaSettings }: Props = $props();
	let isSaving = $state(false);

	// svelte-ignore state_referenced_locally
	let defaultStorageQuotaGb = $state(
		Math.round((mediaSettings.defaultStorageQuotaBytes / (1024 * 1024 * 1024)) * 10) / 10
	);

	$effect(() => {
		defaultStorageQuotaGb =
			Math.round((mediaSettings.defaultStorageQuotaBytes / (1024 * 1024 * 1024)) * 10) / 10;
	});
</script>

<div class="settings-card">
	<div class="card-header">
		<h2 class="card-title">{t('admin.media.defaultQuotaCardTitle')}</h2>
		<p class="card-description">
			{t('admin.media.defaultQuotaCardDesc')}
		</p>
	</div>

	<form
		method="POST"
		action="?/saveDefaultQuota"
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
				<label for="defaultStorageQuotaGb" class="form-label">
					{t('admin.media.defaultQuotaLabel')}
				</label>
				<input
					type="number"
					id="defaultStorageQuotaGb"
					name="defaultStorageQuotaGb"
					class="form-input"
					min="0.1"
					max="100"
					step="0.1"
					bind:value={defaultStorageQuotaGb}
					required
				/>
				<span class="field-hint">
					{t('admin.media.defaultQuotaHint')}
				</span>
			</div>
		</div>

		<div class="form-actions">
			<button type="submit" class="btn-save" disabled={isSaving}>
				{isSaving ? t('admin.media.saving') : t('admin.media.saveQuotaButton')}
			</button>
		</div>
	</form>
</div>
