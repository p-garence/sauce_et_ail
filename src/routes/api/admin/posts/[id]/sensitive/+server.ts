/**
 * @module routes/api/admin/posts/[id]/sensitive/+server
 * @auth Administrateur (requireApiAdmin)
 * @description Active, modifie ou désactive le panneau contenu sensible d'une publication par un administrateur.
 */

import { json } from '@sveltejs/kit';
import { requireApiAdmin } from '#lib/server/auth.ts';
import { updatePostSensitivityByAdmin } from '#lib/server/admin.ts';
import { isValidUuid } from '#lib/utils/validation.ts';
import { normalizeSensitiveState } from '#lib/utils/sensitiveContent.ts';
import type { RequestHandler } from './$types';

export const PATCH: RequestHandler = async ({ request, params }) => {
	await requireApiAdmin(request);
	const postId = params.id;

	if (!isValidUuid(postId)) {
		return json({ error: 'Publication introuvable.' }, { status: 404 });
	}

	try {
		const body = (await request.json().catch(() => ({}))) as {
			isSensitive?: unknown;
			sensitiveReasons?: unknown;
		};
		const normalized = normalizeSensitiveState(body.isSensitive, body.sensitiveReasons);
		const result = await updatePostSensitivityByAdmin({
			postId,
			isSensitive: normalized.isSensitive,
			sensitiveReasons: normalized.sensitiveReasons
		});
		return json(result);
	} catch (err) {
		const message = err instanceof Error ? err.message : 'Erreur lors de la mise à jour.';
		const status = message.includes('introuvable') ? 404 : 400;
		return json({ error: message }, { status });
	}
};
