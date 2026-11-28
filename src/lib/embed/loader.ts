/**
 * Standalone host-side loader served from /embed/v2.js (also available at legacy /embed/v1.js).
 *
 * Keep this body dependency-free and deterministic: the route is immutable and may be cached for a
 * year. Protocol values intentionally mirror messages.ts without importing runtime dependencies.
 */
export const EMBED_LOADER_SOURCE = String.raw`(function () {
	'use strict';

	var PROTOCOL = 'juno-conversation-embed/v1';
	var MIN_HEIGHT = 100;
	var MAX_HEIGHT = 10000;
	var LOCATOR = /^[A-Za-z0-9_-]{16,128}$/;
	var SLUG = /^[A-Za-z0-9_-]+$/;
	var LOCALE = /^[A-Za-z]{2,8}(?:-[A-Za-z0-9]{1,8})*$/;
	var OPAQUE = /^[A-Za-z0-9_-]{32,512}$/;
	var SUBJECT = /^[A-Za-z0-9._:-]{1,256}$/;
	var ERRORS = ['embed-disabled', 'origin-not-allowed', 'initialization-invalid', 'resume-invalid', 'access-unavailable', 'rate-limited', 'internal-error'];
	var memoryCredentials = Object.create(null);
	// Frames for one placement that start without a credential wait for the first issued one,
	// so a page with repeated snippets resumes as one participant instead of several.
	var credentialWaiters = Object.create(null);
	var CREDENTIAL_WAIT_MS = 15000;
	var mounted = typeof WeakMap === 'function' ? new WeakMap() : null;
	var script = document.currentScript;
	var loaderUrl = script && script.src ? safeHttpUrl(script.src) : null;

	function safeHttpUrl(value, base) {
		try {
			var url = new URL(value, base);
			if ((url.protocol !== 'https:' && url.protocol !== 'http:') || url.username || url.password) return null;
			return url;
		} catch (_) {
			return null;
		}
	}

	function ownKeys(value, expected) {
		if (!value || Object.prototype.toString.call(value) !== '[object Object]') return false;
		var keys = Object.keys(value).sort();
		var wanted = expected.slice().sort();
		if (keys.length !== wanted.length) return false;
		for (var i = 0; i < keys.length; i += 1) if (keys[i] !== wanted[i]) return false;
		return true;
	}

	function uuid() {
		if (window.crypto && typeof window.crypto.randomUUID === 'function') return window.crypto.randomUUID();
		if (!window.crypto || typeof window.crypto.getRandomValues !== 'function') throw new Error('Secure randomness is required to mount a Juno embed.');
		var bytes = new Uint8Array(16);
		window.crypto.getRandomValues(bytes);
		bytes[6] = (bytes[6] & 15) | 64;
		bytes[8] = (bytes[8] & 63) | 128;
		var hex = [];
		for (var i = 0; i < bytes.length; i += 1) hex.push((bytes[i] + 256).toString(16).slice(1));
		return hex.slice(0, 4).join('') + '-' + hex.slice(4, 6).join('') + '-' + hex.slice(6, 8).join('') + '-' + hex.slice(8, 10).join('') + '-' + hex.slice(10).join('');
	}

	function resolveEmbedUrl(options) {
		var base = loaderUrl ? loaderUrl.href : undefined;
		var explicit = options.url;
		var url;
		if (typeof explicit === 'string' && explicit) {
			url = safeHttpUrl(explicit, base);
		} else {
			if (!loaderUrl || !SLUG.test(options.organizationSlug || '') || !SLUG.test(options.conversationSlug || '') || !LOCATOR.test(options.embedLocator || '')) return null;
			url = new URL('/o/' + encodeURIComponent(options.organizationSlug) + '/c/' + encodeURIComponent(options.conversationSlug) + '/embed/' + encodeURIComponent(options.embedLocator), loaderUrl.origin);
		}
		if (!url || url.search || url.hash) return null;
		var match = url.pathname.match(/^\/o\/([A-Za-z0-9_-]+)\/c\/([A-Za-z0-9_-]+)\/embed\/([A-Za-z0-9_-]{16,128})$/);
		if (!match) return null;
		return { url: url, locator: match[3] };
	}

	function readCredential(key) {
		try {
			var value = window.localStorage.getItem(key);
			if (typeof value === 'string' && OPAQUE.test(value)) {
				memoryCredentials[key] = value;
				return value;
			}
		} catch (_) {}
		return memoryCredentials[key];
	}

	function writeCredential(key, value) {
		memoryCredentials[key] = value;
		try { window.localStorage.setItem(key, value); } catch (_) {}
	}

	function validIsoDate(value) {
		return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/.test(value) && !isNaN(Date.parse(value));
	}

	function dispatch(container, name, detail) {
		if (typeof window.CustomEvent === 'function') container.dispatchEvent(new window.CustomEvent(name, { detail: detail }));
	}

	function mount(container, options) {
		if (!container || typeof container.appendChild !== 'function') throw new TypeError('A container element is required.');
		if (mounted && mounted.has(container)) return mounted.get(container);
		options = options || {};
		var resolved = resolveEmbedUrl(options);
		if (!resolved) throw new TypeError('A documented Juno embed URL is required.');
		var parentUrl = safeHttpUrl(window.location.href);
		if (!parentUrl || parentUrl.origin === 'null') throw new Error('Juno embeds require an HTTP(S) parent origin.');
		var locale = options.locale;
		var externalSubject = options.externalSubject;
		if (locale !== undefined && (typeof locale !== 'string' || !LOCALE.test(locale))) throw new TypeError('Invalid locale.');
		if (externalSubject !== undefined && (typeof externalSubject !== 'string' || !SUBJECT.test(externalSubject) || externalSubject.indexOf('@') !== -1)) throw new TypeError('Invalid external subject.');

		var frameInstanceId = uuid();
		var junoOrigin = resolved.url.origin;
		var storageKey = 'juno.embed.v1.resume:' + junoOrigin + ':' + resolved.locator;
		var frameUrl = new URL(resolved.url.href);
		frameUrl.hash = new URLSearchParams({ parentOrigin: parentUrl.origin, frameInstanceId: frameInstanceId }).toString();
		var iframe = document.createElement('iframe');
		iframe.src = frameUrl.href;
		iframe.title = options.title || 'Juno';
		iframe.style.width = '100%';
		iframe.style.minHeight = MIN_HEIGHT + 'px';
		iframe.style.border = '0';
		iframe.setAttribute('loading', 'lazy');
		iframe.setAttribute('referrerpolicy', 'strict-origin');

		var destroyed = false;
		var issuing = false;
		function releaseWaiters() {
			if (!issuing) return;
			issuing = false;
			var waiting = credentialWaiters[storageKey] || [];
			delete credentialWaiters[storageKey];
			for (var i = 0; i < waiting.length; i += 1) waiting[i]();
		}
		function sendInitialize() {
			if (destroyed) return;
			var payload = {};
			var resumeCredential = readCredential(storageKey);
			if (resumeCredential === undefined) {
				if (credentialWaiters[storageKey]) {
					credentialWaiters[storageKey].push(sendInitialize);
					return;
				}
				credentialWaiters[storageKey] = [];
				issuing = true;
				if (typeof window.setTimeout === 'function') window.setTimeout(releaseWaiters, CREDENTIAL_WAIT_MS);
			}
			if (locale !== undefined) payload.locale = locale;
			if (resumeCredential !== undefined) payload.resumeCredential = resumeCredential;
			if (externalSubject !== undefined) payload.externalSubject = externalSubject;
			iframe.contentWindow.postMessage({ protocol: PROTOCOL, embedLocator: resolved.locator, frameInstanceId: frameInstanceId, kind: 'juno.embed.initialize', payload: payload }, junoOrigin);
		}
		function onMessage(event) {
			if (destroyed || event.origin !== junoOrigin || event.source !== iframe.contentWindow) return;
			var data = event.data;
			if (!ownKeys(data, ['protocol', 'embedLocator', 'frameInstanceId', 'kind', 'payload']) || data.protocol !== PROTOCOL || data.embedLocator !== resolved.locator || data.frameInstanceId !== frameInstanceId || typeof data.kind !== 'string') return;
			if (data.kind === 'juno.embed.ready') {
				if (!ownKeys(data.payload, [])) return;
				sendInitialize();
			} else if (data.kind === 'juno.embed.resize') {
				if (!ownKeys(data.payload, ['height']) || typeof data.payload.height !== 'number' || !isFinite(data.payload.height) || data.payload.height < MIN_HEIGHT || data.payload.height > MAX_HEIGHT) return;
				iframe.style.height = data.payload.height + 'px';
			} else if (data.kind === 'juno.embed.resume-issued') {
				if (!ownKeys(data.payload, ['credential', 'expiresAt']) || typeof data.payload.credential !== 'string' || !OPAQUE.test(data.payload.credential) || !validIsoDate(data.payload.expiresAt)) return;
				writeCredential(storageKey, data.payload.credential);
				releaseWaiters();
			} else if (data.kind === 'juno.embed.completed') {
				if (!ownKeys(data.payload, [])) return;
				dispatch(container, 'juno:completed', {});
			} else if (data.kind === 'juno.embed.error') {
				if (!ownKeys(data.payload, ['code', 'recoverable']) || ERRORS.indexOf(data.payload.code) === -1 || typeof data.payload.recoverable !== 'boolean') return;
				releaseWaiters();
				dispatch(container, 'juno:error', { code: data.payload.code, recoverable: data.payload.recoverable });
			}
		}
		// Generated snippets mark the script itself. Its children are not rendered HTML;
		// place a real container beside the article's script anchor instead.
		var frameContainer = container;
		if (container.tagName === 'SCRIPT') {
			frameContainer = document.createElement('div');
			container.after(frameContainer);
		}
		window.addEventListener('message', onMessage);
		frameContainer.appendChild(iframe);
		var handle = Object.freeze({
			iframe: iframe,
			frameInstanceId: frameInstanceId,
			destroy: function () {
				if (destroyed) return;
				destroyed = true;
				releaseWaiters();
				window.removeEventListener('message', onMessage);
				if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
				if (frameContainer !== container) frameContainer.remove();
				if (mounted) mounted.delete(container);
			}
		});
		if (mounted) mounted.set(container, handle);
		return handle;
	}

	function mountDeclarative() {
		var containers = document.querySelectorAll('[data-juno-embed]');
		for (var i = 0; i < containers.length; i += 1) {
			var container = containers[i];
			if (mounted && mounted.has(container)) continue;
			var value = container.getAttribute('data-juno-embed');
			var scriptLocator = container.tagName === 'SCRIPT' && LOCATOR.test(value || '') ? value : undefined;
			var options = {
				url: scriptLocator ? undefined : value || container.getAttribute('data-juno-url') || undefined,
				organizationSlug: container.getAttribute('data-juno-organization') || undefined,
				conversationSlug: container.getAttribute('data-juno-conversation') || undefined,
				embedLocator: scriptLocator || container.getAttribute('data-juno-locator') || undefined,
				locale: container.getAttribute('data-juno-locale') || undefined,
				externalSubject: container.getAttribute('data-juno-external-subject') || undefined,
				title: container.getAttribute('data-juno-title') || undefined
			};
			try {
				// Resolve relative to this script, but reuse the first loader's mount registry.
				// Multiple async article snippets may each execute the loader again.
				var resolved = resolveEmbedUrl(options);
				if (!resolved) throw new TypeError('A documented Juno embed URL is required.');
				options.url = resolved.url.href;
				api.mount(container, options);
			} catch (error) { dispatch(container, 'juno:error', { code: 'initialization-invalid', recoverable: false }); }
		}
	}

	// Cached legacy loaders may own a frozen JunoEmbed global. Share only modern mounts.
	var apiKey = typeof Symbol === 'function' && typeof Symbol.for === 'function' ? Symbol.for('juno.embed.loader.v2') : '__junoEmbedLoaderV2';
	var api = window[apiKey];
	if (!api) {
		api = Object.freeze({ mount: mount });
		Object.defineProperty(window, apiKey, { value: api, configurable: false, writable: false });
	}
	if (!window.JunoEmbed) Object.defineProperty(window, 'JunoEmbed', { value: api, configurable: false, writable: false });
	if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mountDeclarative, { once: true });
	else mountDeclarative();
})();
`;
