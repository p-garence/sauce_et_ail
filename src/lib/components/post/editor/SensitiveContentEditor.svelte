<script lang="ts">
	/**
	 * @component SensitiveContentEditor
	 * @domain post
	 * @description Contrôle réutilisable pour activer/désactiver un panneau de contenu sensible
	 * et gérer la liste libre des causes (avec 4 suggestions rapides).
	 */
	import Icon from '#lib/components/ui/Icon.svelte';
	import { t } from '#lib/i18n/index.ts';
	import {
		MAX_SENSITIVE_REASONS,
		MAX_SENSITIVE_REASON_LENGTH,
		normalizeSensitiveReasons
	} from '#lib/utils/sensitiveContent.ts';

	interface Props {
		isSensitive: boolean;
		reasons: string[];
		label?: string;
		hint?: string;
		compact?: boolean;
		disabled?: boolean;
		onchange?: () => void;
	}

	let {
		isSensitive = $bindable(false),
		reasons = $bindable<string[]>([]),
		label = '',
		hint = '',
		compact = false,
		disabled = false,
		onchange
	}: Props = $props();

	let customInput = $state('');
	let customInputEl = $state<HTMLInputElement | null>(null);

	const presetKeys = ['nudity', 'violence', 'spoiler', 'flashingLights'] as const;
	let presets = $derived(presetKeys.map((k) => t(`publish.sensitive.presets.${k}`)));

	function hasReason(value: string): boolean {
		const target = value.trim().toLocaleLowerCase();
		return reasons.some((r) => r.trim().toLocaleLowerCase() === target);
	}

	function addReason(raw: string) {
		const cleaned = raw.replace(/\s+/g, ' ').trim().slice(0, MAX_SENSITIVE_REASON_LENGTH);
		if (!cleaned) return;
		if (hasReason(cleaned) || reasons.length >= MAX_SENSITIVE_REASONS) return;
		reasons = normalizeSensitiveReasons([...reasons, cleaned]);
		onchange?.();
	}

	function removeReason(reasonToRemove: string) {
		const target = reasonToRemove.trim().toLocaleLowerCase();
		reasons = reasons.filter((r) => r.trim().toLocaleLowerCase() !== target);
		onchange?.();
	}

	function togglePreset(preset: string) {
		if (disabled) return;
		if (hasReason(preset)) {
			removeReason(preset);
		} else {
			addReason(preset);
		}
	}

	function commitInput() {
		if (!customInput.trim()) return;
		const parts = customInput
			.split(',')
			.map((p) => p.trim())
			.filter(Boolean);
		for (const part of parts) {
			addReason(part);
		}
		customInput = '';
	}

	function handleKeydown(e: KeyboardEvent) {
		if (e.key === 'Enter' || e.key === ',') {
			e.preventDefault();
			commitInput();
		}
	}

	$effect(() => {
		const form = customInputEl?.form;
		if (!form) return;
		const onFormSubmit = () => commitInput();
		form.addEventListener('submit', onFormSubmit, { capture: true });
		return () => form.removeEventListener('submit', onFormSubmit, { capture: true });
	});

	function handleToggle(e: Event) {
		const checked = (e.currentTarget as HTMLInputElement).checked;
		isSensitive = checked;
		if (!checked) {
			reasons = [];
			customInput = '';
		}
		onchange?.();
	}
</script>

<div class={['sensitive-editor', { compact, active: isSensitive, disabled }]}>
	<label class="sensitive-toggle">
		<input type="checkbox" checked={isSensitive} {disabled} onchange={handleToggle} />
		<span class="toggle-icon">
			<Icon name="status.visibility_off" size={compact ? 15 : 16} />
		</span>
		<span class="toggle-label">{label || t('publish.sensitive.togglePost')}</span>
	</label>

	{#if hint}
		<p class="sensitive-hint">{hint}</p>
	{/if}

	{#if isSensitive && !disabled}
		<div class="sensitive-body">
			<div class="preset-chips" role="group" aria-label={t('publish.sensitive.suggestionsLabel')}>
				{#each presets as preset (preset)}
					{const active = $derived(hasReason(preset))}
					<button
						type="button"
						class={['preset-chip', { selected: active }]}
						onclick={() => togglePreset(preset)}
						aria-pressed={active}
					>
						{active ? '✓ ' : '+ '}{preset}
					</button>
				{/each}
			</div>

			<div class="custom-reason-row">
				<input
					bind:this={customInputEl}
					type="text"
					class="custom-reason-input"
					bind:value={customInput}
					maxlength={MAX_SENSITIVE_REASON_LENGTH}
					placeholder={t('publish.sensitive.inputPlaceholder')}
					onkeydown={handleKeydown}
					disabled={reasons.length >= MAX_SENSITIVE_REASONS}
				/>
				<button
					type="button"
					class="btn-add-reason"
					onclick={commitInput}
					disabled={!customInput.trim() || reasons.length >= MAX_SENSITIVE_REASONS}
				>
					{t('publish.sensitive.addReason')}
				</button>
			</div>

			{#if reasons.length > 0}
				<div class="active-reasons">
					{#each reasons as reason (reason)}
						<span class="reason-pill">
							<span>{reason}</span>
							<button
								type="button"
								class="remove-reason-btn"
								onclick={() => removeReason(reason)}
								aria-label={t('publish.sensitive.removeReasonAria', { reason })}
							>
								×
							</button>
						</span>
					{/each}
				</div>
			{/if}
		</div>
	{/if}
</div>

<style>
	.sensitive-editor {
		background: var(--bg-subtle);
		border: 1px solid var(--border-color);
		border-radius: var(--radius-md);
		padding: 12px 14px;
		display: flex;
		flex-direction: column;
		gap: 10px;
	}

	.sensitive-editor.compact {
		padding: 10px 12px;
		border-radius: var(--radius-sm);
		gap: 8px;
	}

	.sensitive-editor.active {
		border-color: var(--warning);
		background: color-mix(in srgb, var(--warning) 8%, var(--bg-subtle));
	}

	.sensitive-editor.disabled {
		opacity: 0.65;
	}

	.sensitive-toggle {
		display: flex;
		align-items: center;
		gap: 8px;
		cursor: pointer;
		font-size: 0.9rem;
		font-weight: 600;
		color: var(--text-heading);
		user-select: none;
	}

	.sensitive-editor.disabled .sensitive-toggle {
		cursor: not-allowed;
	}

	.sensitive-toggle input[type='checkbox'] {
		width: 16px;
		height: 16px;
		accent-color: var(--accent);
		cursor: pointer;
		margin: 0;
	}

	.toggle-icon {
		display: inline-flex;
		align-items: center;
		color: var(--text-secondary);
	}

	.sensitive-hint {
		margin: 0;
		font-size: 0.8rem;
		color: var(--text-muted);
		line-height: 1.35;
	}

	.sensitive-body {
		display: flex;
		flex-direction: column;
		gap: 8px;
		padding-top: 2px;
	}

	.preset-chips {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
	}

	.preset-chip {
		border: 1px solid var(--border-color);
		background: var(--bg-surface);
		color: var(--text-secondary);
		border-radius: 999px;
		padding: 4px 10px;
		font-size: 0.8rem;
		cursor: pointer;
		transition:
			background 0.15s,
			border-color 0.15s,
			color 0.15s;
	}

	.preset-chip:hover {
		border-color: var(--accent);
		color: var(--text-heading);
	}

	.preset-chip.selected {
		background: var(--accent);
		border-color: var(--accent);
		color: var(--text-on-accent);
	}

	.custom-reason-row {
		display: flex;
		gap: 6px;
	}

	.custom-reason-input {
		flex: 1;
		min-width: 0;
		padding: 7px 10px;
		border: 1px solid var(--border-color);
		border-radius: var(--radius-sm);
		background: var(--bg-surface);
		color: var(--text-primary);
		font-size: 0.85rem;
	}

	.btn-add-reason {
		padding: 7px 12px;
		border: 1px solid var(--border-color);
		border-radius: var(--radius-sm);
		background: var(--bg-surface);
		color: var(--text-heading);
		font-size: 0.82rem;
		font-weight: 600;
		cursor: pointer;
		white-space: nowrap;
	}

	.btn-add-reason:disabled {
		opacity: 0.5;
		cursor: not-allowed;
	}

	.active-reasons {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
	}

	.reason-pill {
		display: inline-flex;
		align-items: center;
		gap: 5px;
		background: var(--bg-surface);
		border: 1px solid var(--border-color);
		color: var(--text-heading);
		border-radius: 999px;
		padding: 3px 8px 3px 10px;
		font-size: 0.8rem;
		font-weight: 500;
	}

	.remove-reason-btn {
		border: none;
		background: transparent;
		color: var(--text-muted);
		cursor: pointer;
		font-size: 1rem;
		line-height: 1;
		padding: 0 2px;
	}

	.remove-reason-btn:hover {
		color: var(--danger);
	}
</style>
