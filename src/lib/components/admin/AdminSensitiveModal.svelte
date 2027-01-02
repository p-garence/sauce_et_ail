<script lang="ts">
	/**
	 * @component AdminSensitiveModal
	 * @domain Admin / Posts
	 * @description Modale de modération permettant à un administrateur d'activer, modifier ou retirer
	 * le panneau de contenu sensible d'une publication.
	 */
	import SensitiveContentEditor from '#lib/components/post/editor/SensitiveContentEditor.svelte';
	import { t } from '#lib/i18n/index.ts';

	interface Props {
		open: boolean;
		postId: string;
		initialSensitive: boolean;
		initialReasons?: string[];
		onClose: () => void;
		onSaved: (result: { isSensitive: boolean; sensitiveReasons: string[] }) => void;
	}

	let {
		open,
		postId,
		initialSensitive = false,
		initialReasons = [],
		onClose,
		onSaved
	}: Props = $props();

	let isSensitive = $state(false);
	let reasons = $state<string[]>([]);
	let isSaving = $state(false);
	let errorMessage = $state('');

	$effect(() => {
		if (open) {
			isSensitive = Boolean(initialSensitive);
			reasons = Array.isArray(initialReasons) ? [...initialReasons] : [];
			errorMessage = '';
		}
	});

	async function handleSave() {
		if (isSaving) return;
		isSaving = true;
		errorMessage = '';

		try {
			const res = await fetch(`/api/admin/posts/${encodeURIComponent(postId)}/sensitive`, {
				method: 'PATCH',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					isSensitive,
					sensitiveReasons: isSensitive ? reasons : []
				})
			});
			const data = (await res.json().catch(() => ({}))) as {
				isSensitive?: boolean;
				sensitiveReasons?: string[];
				error?: string;
			};

			if (!res.ok) {
				errorMessage = data.error || t('admin.posts.sensitiveSaveError');
				return;
			}

			onSaved({
				isSensitive: Boolean(data.isSensitive),
				sensitiveReasons: Array.isArray(data.sensitiveReasons) ? data.sensitiveReasons : []
			});
			onClose();
		} catch {
			errorMessage = t('admin.posts.sensitiveSaveError');
		} finally {
			isSaving = false;
		}
	}

	function handleBackdropClick(e: MouseEvent) {
		if (e.target === e.currentTarget && !isSaving) {
			onClose();
		}
	}
</script>

<svelte:window
	onkeydown={(e) => {
		if (open && e.key === 'Escape' && !isSaving) onClose();
	}}
/>

{#if open}
	<!-- svelte-ignore a11y_click_events_have_key_events -->
	<div
		class="modal-backdrop"
		role="dialog"
		aria-modal="true"
		aria-label={t('admin.posts.sensitiveModalTitle')}
		tabindex="-1"
		onclick={handleBackdropClick}
	>
		<form
			class="modal-card"
			onsubmit={(e) => {
				e.preventDefault();
				void handleSave();
			}}
		>
			<div class="modal-header">
				<h3>{t('admin.posts.sensitiveModalTitle')}</h3>
				<button
					type="button"
					class="close-btn"
					onclick={onClose}
					disabled={isSaving}
					aria-label="×"
				>
					×
				</button>
			</div>

			{#if errorMessage}
				<p class="modal-error">{errorMessage}</p>
			{/if}

			<SensitiveContentEditor
				bind:isSensitive
				bind:reasons
				label={t('publish.sensitive.togglePost')}
			/>

			<div class="modal-actions">
				<button type="button" class="btn-cancel" onclick={onClose} disabled={isSaving}>
					{t('common.actions.cancel')}
				</button>
				<button type="submit" class="btn-save" disabled={isSaving}>
					{isSaving ? t('common.status.loading') : t('common.actions.save')}
				</button>
			</div>
		</form>
	</div>
{/if}

<style>
	.modal-backdrop {
		position: fixed;
		inset: 0;
		z-index: var(--z-modal);
		background: var(--bg-backdrop);
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 16px;
	}

	.modal-card {
		width: 100%;
		max-width: 460px;
		background: var(--bg-surface);
		border: 1px solid var(--border-color);
		border-radius: var(--radius-lg);
		padding: 18px;
		display: flex;
		flex-direction: column;
		gap: 14px;
		box-shadow: var(--shadow-lg);
	}

	.modal-header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
	}

	.modal-header h3 {
		margin: 0;
		font-size: 1rem;
		color: var(--text-heading);
	}

	.close-btn {
		border: none;
		background: transparent;
		color: var(--text-muted);
		font-size: 1.4rem;
		line-height: 1;
		cursor: pointer;
		padding: 2px 6px;
	}

	.modal-error {
		margin: 0;
		padding: 8px 10px;
		border-radius: var(--radius-sm);
		background: var(--danger-soft);
		color: var(--danger-text);
		font-size: 0.85rem;
	}

	.modal-actions {
		display: flex;
		justify-content: flex-end;
		gap: 8px;
	}

	.btn-cancel,
	.btn-save {
		padding: 8px 14px;
		border-radius: var(--radius-sm);
		font-size: 0.88rem;
		font-weight: 600;
		cursor: pointer;
	}

	.btn-cancel {
		background: var(--bg-subtle);
		color: var(--text-primary);
		border: 1px solid var(--border-color);
	}

	.btn-save {
		background: var(--accent);
		color: var(--text-on-accent);
		border: none;
	}

	.btn-save:disabled,
	.btn-cancel:disabled {
		opacity: 0.6;
		cursor: not-allowed;
	}
</style>
