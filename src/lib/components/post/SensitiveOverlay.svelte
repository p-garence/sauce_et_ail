<script lang="ts">
	/**
	 * @component SensitiveOverlay
	 * @domain post
	 * @description Panneau d'avertissement masquant un post entier ou une slide de carrousel
	 * jusqu'à ce que l'utilisateur clique sur « Voir le contenu ».
	 */
	import Icon from '#lib/components/ui/Icon.svelte';
	import { t } from '#lib/i18n/index.ts';

	interface Props {
		reasons?: string[];
		variant?: 'post' | 'slide' | 'video';
		onReveal: () => void;
	}

	let { reasons = [], variant = 'post', onReveal }: Props = $props();

	function handleReveal(e: MouseEvent) {
		e.stopPropagation();
		onReveal();
	}
</script>

<!-- svelte-ignore a11y_click_events_have_key_events -->
<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<div
	class={['sensitive-overlay', `variant-${variant}`]}
	role="region"
	aria-label={t('feed.sensitive.title')}
	onclick={(e) => e.stopPropagation()}
	ondblclick={(e) => e.stopPropagation()}
>
	<div class="sensitive-card">
		<div class="sensitive-icon" aria-hidden="true">
			<Icon name="status.visibility_off" size={28} />
		</div>
		<p class="sensitive-title">{t('feed.sensitive.title')}</p>

		{#if reasons.length > 0}
			<ul class="sensitive-reasons-list">
				{#each reasons as reason (reason)}
					<li>{reason}</li>
				{/each}
			</ul>
		{/if}

		<button type="button" class="btn-reveal-sensitive" onclick={handleReveal}>
			<Icon name="status.visibility" size={16} />
			<span>{t('feed.sensitive.reveal')}</span>
		</button>
	</div>
</div>

<style>
	.sensitive-overlay {
		width: 100%;
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 32px 20px;
		box-sizing: border-box;
		background: var(--bg-subtle);
		color: var(--text-primary);
	}

	.sensitive-overlay.variant-post {
		min-height: 220px;
		border-top: 1px solid var(--border-default);
		border-bottom: 1px solid var(--border-default);
	}

	.sensitive-overlay.variant-slide {
		height: 100%;
		min-height: 300px;
		border-top: 1px solid var(--border-default);
		border-bottom: 1px solid var(--border-default);
	}

	.sensitive-overlay.variant-video {
		position: absolute;
		inset: 0;
		z-index: 20;
	}

	.sensitive-card {
		max-width: 340px;
		width: 100%;
		display: flex;
		flex-direction: column;
		align-items: center;
		text-align: center;
		gap: 12px;
	}

	.sensitive-icon {
		width: 52px;
		height: 52px;
		border-radius: 50%;
		display: flex;
		align-items: center;
		justify-content: center;
		background: var(--bg-hover);
		color: var(--text-heading);
	}

	.sensitive-title {
		margin: 0;
		font-size: 1rem;
		font-weight: 700;
		color: var(--text-heading);
	}

	.sensitive-reasons-list {
		margin: 0;
		padding: 0 0 0 18px;
		text-align: left;
		display: flex;
		flex-direction: column;
		gap: 4px;
		font-size: 0.9rem;
		color: var(--text-secondary);
	}

	.btn-reveal-sensitive {
		margin-top: 4px;
		display: inline-flex;
		align-items: center;
		gap: 8px;
		padding: 9px 18px;
		border-radius: var(--radius-full);
		border: 1px solid var(--border-strong);
		background: var(--bg-surface);
		color: var(--text-heading);
		font-size: 0.88rem;
		font-weight: 600;
		cursor: pointer;
		transition:
			background 0.15s,
			border-color 0.15s,
			transform 0.1s;
	}

	.btn-reveal-sensitive:hover {
		background: var(--bg-hover);
	}

	.btn-reveal-sensitive:active {
		transform: scale(0.98);
	}
</style>
