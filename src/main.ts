// pattern: Imperative Shell
// Feed hub entry point — wires all tenants and starts the server

import { createFeedHub } from 'propter-bsky-kit/feed-hub';
import { create3cbTenant } from './tenants/3cb.js';
import { createAutogolpeTenant } from './tenants/autogolpe.js';
import { createSkeetwolfTenant } from './tenants/skeetwolf.js';
import { createYsaTenant } from './tenants/ysa.js';

const PORT = Number(process.env['HUB_PORT']) || 3010;
const HOSTNAME = process.env['HUB_HOSTNAME'] ?? 'malone.taildf301e.ts.net';

const server = createFeedHub({
	port: PORT,
	hostname: HOSTNAME,
	tenants: [
		createSkeetwolfTenant(),
		createYsaTenant(),
		createAutogolpeTenant(),
		create3cbTenant(),
	],
});

process.on('SIGTERM', () => {
	console.log('shutting down feed hub...');
	server.close(() => process.exit(0));
});

process.on('SIGINT', () => {
	console.log('shutting down feed hub...');
	server.close(() => process.exit(0));
});
