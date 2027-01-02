<!--
  @component AdminDefaultsPage
  @domain admin
  @description Page dédiée aux valeurs par défaut attribuées à chaque nouveau membre
  (flux, groupes, invitations, quota de stockage et confidentialité initiale).
-->
<script lang="ts">
	import type { PageData, ActionData } from './$types';
	import AdminDefaultsSettings from '#lib/components/admin/settings/AdminDefaultsSettings.svelte';
	import AdminDefaultQuotaCard from '#lib/components/admin/settings/AdminDefaultQuotaCard.svelte';
	import AdminPrivacySettings from '#lib/components/admin/settings/AdminPrivacySettings.svelte';
	import Alert from '#lib/components/ui/Alert.svelte';
	import { t } from '#lib/i18n/index.ts';
	import { isOwner } from '#lib/permissions/roles.ts';

	interface Props {
		data: PageData;
		form: ActionData;
	}

	let { data, form }: Props = $props();
	let instanceSettings = $derived(data.instanceSettings);
	let userIsOwner = $derived(isOwner(data.sessionUser?.role));
</script>

<div class="admin-page admin-defaults-container">
	<header class="page-header">
		<div>
			<h1 class="page-title">{t('admin.defaultsPage.title')}</h1>
			<p class="page-desc">{t('admin.defaultsPage.desc')}</p>
		</div>
	</header>

	{#if form?.message}
		<Alert variant={form.success ? 'success' : 'error'}>
			{form.message}
		</Alert>
	{/if}

	<AdminDefaultsSettings contentDefaults={instanceSettings.contentDefaults} />

	{#if userIsOwner}
		<AdminDefaultQuotaCard mediaSettings={instanceSettings.mediaSettings} />
		<AdminPrivacySettings privacySettings={instanceSettings.privacySettings} />
	{/if}
</div>

<style>
	.admin-defaults-container {
		max-width: 960px;
	}
</style>
