<!--
  @component AdminSettingsPage
  @domain admin
  @description Page d'administration centrale pour la configuration de l'instance :
  accès public/privé et identité en premier plan, paramètres médias et réglages avancés.
-->
<script lang="ts">
	import { browser } from '$app/env';
	import { untrack } from 'svelte';
	import { page } from '$app/state';
	import type { PageData, ActionData } from './$types';
	import AdminInstanceAccessCard from '#lib/components/admin/settings/AdminInstanceAccessCard.svelte';
	import AdminGeneralSettings from '#lib/components/admin/settings/AdminGeneralSettings.svelte';
	import AdminMediaSettings from '#lib/components/admin/settings/AdminMediaSettings.svelte';
	import AdminPerformanceSettings from '#lib/components/admin/settings/AdminPerformanceSettings.svelte';
	import Alert from '#lib/components/ui/Alert.svelte';
	import { t } from '#lib/i18n/index.ts';
	import { isOwner } from '#lib/permissions/roles.ts';

	interface Props {
		data: PageData;
		form: ActionData;
	}

	let { data, form }: Props = $props();

	type SettingsTab = 'general' | 'media' | 'performance';

	let instanceSettings = $derived(data.instanceSettings);
	let userIsOwner = $derived(isOwner(data.sessionUser?.role));

	function resolveTabFromUrl(isOwnerUser: boolean): SettingsTab {
		if (!isOwnerUser) return 'general';
		const raw = page.url.searchParams.get('tab');
		if (raw === 'media' || raw === 'performance') return raw;
		return 'general';
	}

	let activeTab = $state<SettingsTab>(untrack(() => resolveTabFromUrl(userIsOwner)));

	$effect(() => {
		activeTab = resolveTabFromUrl(userIsOwner);
	});

	function selectTab(tab: SettingsTab) {
		activeTab = tab;
		if (browser) {
			const nextUrl = new URL(window.location.href);
			if (tab === 'general') {
				nextUrl.searchParams.delete('tab');
			} else {
				nextUrl.searchParams.set('tab', tab);
			}
			window.history.replaceState(window.history.state, '', nextUrl);
		}
	}
</script>

<div class="admin-page admin-settings-container">
	<header class="page-header">
		<div>
			<h1 class="page-title">{t('admin.settings.title')}</h1>
			<p class="page-desc">
				{t('admin.settings.desc')}
			</p>
		</div>
	</header>

	{#if form?.message}
		<Alert variant={form.success ? 'success' : 'error'}>
			{form.message}
		</Alert>
	{/if}

	<div class="tabs-nav" role="tablist">
		<button
			type="button"
			role="tab"
			aria-selected={activeTab === 'general'}
			class={['tab-btn', { active: activeTab === 'general' }]}
			onclick={() => selectTab('general')}
		>
			{t('admin.settings.tabGeneral')}
		</button>
		{#if userIsOwner}
			<button
				type="button"
				role="tab"
				aria-selected={activeTab === 'media'}
				class={['tab-btn', { active: activeTab === 'media' }]}
				onclick={() => selectTab('media')}
			>
				{t('admin.settings.tabMedia')}
			</button>
			<button
				type="button"
				role="tab"
				aria-selected={activeTab === 'performance'}
				class={['tab-btn', { active: activeTab === 'performance' }]}
				onclick={() => selectTab('performance')}
			>
				{t('admin.settings.tabPerformance')}
			</button>
		{/if}
	</div>

	<div class="tab-content">
		{#if activeTab === 'general'}
			{#if userIsOwner}
				<AdminInstanceAccessCard privacySettings={instanceSettings.privacySettings} />
			{/if}
			<AdminGeneralSettings generalSettings={instanceSettings.generalSettings} />
		{:else if activeTab === 'media' && userIsOwner}
			<AdminMediaSettings mediaSettings={instanceSettings.mediaSettings} />
		{:else if activeTab === 'performance' && userIsOwner}
			<AdminPerformanceSettings performanceSettings={instanceSettings.performanceSettings} />
		{/if}
	</div>
</div>

<style>
	.admin-settings-container {
		max-width: 960px;
	}

	.tabs-nav {
		display: flex;
		gap: 8px;
		border-bottom: 2px solid var(--border-default);
		overflow-x: auto;
		padding-bottom: 2px;
	}

	.tab-content {
		padding-top: 4px;
		display: flex;
		flex-direction: column;
		gap: 20px;
	}
</style>
