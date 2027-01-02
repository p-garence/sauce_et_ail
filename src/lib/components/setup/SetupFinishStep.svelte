<script lang="ts">
	import { enhance } from '$app/forms';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { t } from '#lib/i18n/index.ts';

	/**
	 * Propriétés du composant SetupFinishStep
	 */
	interface Props {
		/** Nom affiché validé lors de l'étape 1 */
		name: string;
		/** Biographie rédigée lors de l'étape 1 */
		bio: string;
		/** URL de l'avatar téléversé */
		finalAvatarUrl: string | null;
		/** Profil public */
		isPublicProfile?: boolean;
		/** Approbation manuelle des abonnés */
		requireFollowRequest: boolean;
		/** Approbation manuelle des messages */
		requireMessageApproval: boolean;
		/** Afficher les abonnés */
		showFollowers: boolean;
		/** Afficher les abonnements */
		showFollowing: boolean;
		/** Callback pour revenir à l'étape précédente */
		onPrev: () => void;
	}

	let {
		name,
		bio,
		finalAvatarUrl,
		isPublicProfile = true,
		requireFollowRequest,
		requireMessageApproval,
		showFollowers,
		showFollowing,
		onPrev
	}: Props = $props();

	let isLoadingForm = $state(false);
</script>

<!--
  @component SetupFinishStep
  @domain setup
  @description Étape 5 de l'onboarding : finalisation et enregistrement de la configuration initiale.
-->

<form
	method="POST"
	action="?/completeSetup"
	{@attach enhance(() => {
		isLoadingForm = true;
		return async ({ update, result }) => {
			isLoadingForm = false;
			if (result.type === 'success') {
				await goto(resolve('flux'));
			} else {
				await update({ reset: false });
			}
		};
	})}
>
	<!-- Données consolidées de tout l'onboarding -->
	<input type="hidden" name="name" value={name} />
	<input type="hidden" name="bio" value={bio} />
	<input type="hidden" name="avatarUrl" value={finalAvatarUrl || ''} />
	<input type="hidden" name="isPublicProfile" value={String(isPublicProfile)} />
	<input type="hidden" name="requireFollowRequest" value={String(requireFollowRequest)} />
	<input type="hidden" name="requireMessageApproval" value={String(requireMessageApproval)} />
	<input type="hidden" name="showFollowers" value={String(showFollowers)} />
	<input type="hidden" name="showFollowing" value={String(showFollowing)} />

	<div class="step-content center-content">
		<h2 class="title">{t('auth.setup.finishTitle')}</h2>
		<p class="finish-subtitle">{t('auth.setup.finishSubtitle')}</p>

		<div class="actions space-between" style="width: 100%; margin-top: 32px;">
			<button type="button" class="btn-secondary" onclick={onPrev}>{t('auth.setup.back')}</button>
			<button type="submit" class="btn-primary" disabled={isLoadingForm}>
				{isLoadingForm ? t('auth.setup.saving') : t('auth.setup.finishButton')}
			</button>
		</div>
	</div>
</form>

<style>
	.step-content.center-content {
		text-align: center;
		padding-top: 48px;
		padding-bottom: 48px;
	}

	.finish-subtitle {
		margin: 8px 0 0;
		color: var(--text-muted);
		font-size: 0.92rem;
		line-height: 1.45;
	}
</style>
