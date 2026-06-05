// pattern: Imperative Shell
// 3CBlue tenant — feed of human replies to bot threads + dashboard

import { readFileSync, watch } from 'node:fs';
import { resolve } from 'node:path';
import Database from 'better-sqlite3';
import { generateDashboardFromDb } from '../../../3cblue/dist/dashboard-html.js';
import { createFeedHandler } from 'propter-bsky-kit/feed-handler';
import type { FeedTenant } from 'propter-bsky-kit/feed-hub';

const DB_PATH = process.env['TCB_DB'] ?? '/home/user/Projects/3cblue/data/3cblue.db';
const PUBLISHER_DID = process.env['TCB_PUBLISHER_DID'] ?? 'did:plc:nd3kyr6tifvp2ie5wyxmqqu7';
const FAQ_PATH = resolve(import.meta.dirname, '../../faq/3cb.html');

interface PostRow {
	uri: string;
	feed_id: string;
	indexed_at: number;
}

export function create3cbTenant(): FeedTenant {
	const db = new Database(DB_PATH, { readonly: true });
	db.pragma('journal_mode = WAL');

	const BOT_DID = PUBLISHER_DID; // bot posts are authored by the publisher
	const queryPosts = db.prepare(
		'SELECT uri, feed_id, indexed_at FROM feed_posts WHERE feed_id = ? AND author_did != ? ORDER BY indexed_at DESC LIMIT ?',
	);
	const queryPostsCursor = db.prepare(
		'SELECT uri, feed_id, indexed_at FROM feed_posts WHERE feed_id = ? AND author_did != ? AND indexed_at < ? ORDER BY indexed_at DESC LIMIT ?',
	);
	const queryFeedIds = db.prepare('SELECT DISTINCT feed_id FROM feed_posts ORDER BY feed_id');

	const feedHandler = createFeedHandler({
		publisherDid: PUBLISHER_DID,
		rkeyPrefix: '3cb',
		getPosts: (feedKey, limit, cursor) => {
			const rows = (
				cursor
					? queryPostsCursor.all(feedKey, BOT_DID, cursor, limit)
					: queryPosts.all(feedKey, BOT_DID, limit)
			) as PostRow[];
			return rows.map((r) => ({ uri: r.uri, indexedAt: r.indexed_at }));
		},
		listFeedKeys: () => {
			const rows = queryFeedIds.all() as { feed_id: string }[];
			return rows.map((r) => r.feed_id);
		},
		close: () => db.close(),
	});

	// Dashboard: regenerate every 60s from DB
	const dashboardDb = new Database(DB_PATH, { readonly: true });
	dashboardDb.pragma('journal_mode = WAL');
	const pages: Record<string, string> = {};

	function refreshDashboard() {
		try {
			pages.dashboard = generateDashboardFromDb(dashboardDb);
		} catch (err) {
			console.error('[3cb] dashboard refresh failed:', err);
		}
	}
	refreshDashboard();
	const dashboardTimer = setInterval(refreshDashboard, 60_000);

	// Re-read FAQ on file change so edits take effect without restart
	let faqCache = readFileSync(FAQ_PATH, 'utf8');
	const faqWatcher = watch(FAQ_PATH, () => {
		try { faqCache = readFileSync(FAQ_PATH, 'utf8'); } catch {}
	});

	const originalClose = feedHandler.close;
	feedHandler.close = () => {
		faqWatcher.close();
		clearInterval(dashboardTimer);
		dashboardDb.close();
		originalClose?.();
	};

	return {
		name: '3cb',
		rkeyPrefix: '3cb',
		get faqHtml() { return faqCache; },
		pages,
		feedHandler,
	};
}
