// pattern: Imperative Shell
// YourStaunchAlly tenant — opens game_posts DB, creates feed handler

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import Database from 'better-sqlite3';
import { createFeedHandler } from 'propter-bsky-kit/feed-handler';
import type { FeedTenant } from 'propter-bsky-kit/feed-hub';

const DB_PATH = process.env['YSA_DB'] ?? '/home/user/Projects/yourstaunchally/data/yourstaunchally.db';
const PUBLISHER_DID = process.env['YSA_PUBLISHER_DID'] ?? '';
const FAQ_PATH = resolve(import.meta.dirname, '../../faq/ysa.html');

interface PostRow {
	uri: string;
	game_id: string;
	indexed_at: number;
}

export function createYsaTenant(): FeedTenant {
	const db = new Database(DB_PATH, { readonly: true });
	db.pragma('journal_mode = WAL');

	const queryPosts = db.prepare(
		'SELECT uri, game_id, indexed_at FROM game_posts WHERE game_id = ? ORDER BY indexed_at DESC LIMIT ?',
	);
	const queryPostsCursor = db.prepare(
		'SELECT uri, game_id, indexed_at FROM game_posts WHERE game_id = ? AND indexed_at < ? ORDER BY indexed_at DESC LIMIT ?',
	);
	const queryGameIds = db.prepare('SELECT DISTINCT game_id FROM game_posts ORDER BY game_id');

	const feedHandler = createFeedHandler({
		publisherDid: PUBLISHER_DID,
		rkeyPrefix: 'diplo',
		getPosts: (feedKey, limit, cursor) => {
			const rows = (
				cursor
					? queryPostsCursor.all(feedKey, cursor, limit)
					: queryPosts.all(feedKey, limit)
			) as PostRow[];
			return rows.map((r) => ({ uri: r.uri, indexedAt: r.indexed_at }));
		},
		listFeedKeys: () => {
			const rows = queryGameIds.all() as { game_id: string }[];
			return rows.map((r) => r.game_id);
		},
		close: () => db.close(),
	});

	return {
		name: 'ysa',
		rkeyPrefix: 'diplo',
		faqHtml: readFileSync(FAQ_PATH, 'utf8'),
		feedHandler,
	};
}
