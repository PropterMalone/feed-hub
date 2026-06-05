// pattern: Imperative Shell
// Autogolpe tenant — FAQ-only (no feed handler yet)

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { FeedTenant } from 'propter-bsky-kit/feed-hub';

const FAQ_PATH = resolve(import.meta.dirname, '../../faq/autogolpe.html');

export function createAutogolpeTenant(): FeedTenant {
	return {
		name: 'autogolpe',
		rkeyPrefix: 'autogolpe',
		faqHtml: readFileSync(FAQ_PATH, 'utf8'),
	};
}
