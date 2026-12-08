// Reads a khinsider album in the browser and sends it to KHID
// Used by the browser extension and the bookmarklet
// Messages between the tabs (JSON strings): khid-ready, khid-progress, khid-import, khid-abort, khid-imported, khid-error
(function () {
    'use strict';

    const KHINSIDER_HOST = 'downloads.khinsider.com';
    const AUDIO_EXTENSIONS = ['mp3', 'flac', 'ogg', 'm4a', 'aac', 'opus', 'wav'];
    const NON_FORMAT_HEADERS = ['', 'cd', '#', 'song name'];
    const SONG_PAGE_CONCURRENCY = 3;
    const KHID_READY_TIMEOUT = 30000;
    const PANEL_ID = 'khid-import-panel';

    // Firefox content scripts need content.fetch to request as the page
    const pageFetch = (typeof content !== 'undefined' && content && typeof content.fetch === 'function')
        ? content.fetch.bind(content)
        : fetch.bind(globalThis);

    function isAlbumPage(location) {
        return location.hostname === KHINSIDER_HOST
            && /^\/game-soundtracks\/album\/[^/]+\/?$/.test(location.pathname);
    }

    function readAlbumPage(doc, pageUrl) {
        const albumUrl = pageUrl.split(/[?#]/)[0].replace(/\/$/, '');
        const absolute = (href) => new URL(href, albumUrl).href;

        const formats = [...doc.querySelectorAll('#songlist_header > th')]
            .map((th) => th.textContent.trim().toLowerCase())
            .filter((text) => !NON_FORMAT_HEADERS.includes(text));

        const songs = [];
        const seen = new Set();
        for (const row of doc.querySelectorAll('#songlist tr:not([id])')) {
            const anchor = row.querySelector('td.album-track-title a[href]')
                || [...row.querySelectorAll('a[href]')].find((a) => a.textContent.trim() !== '');
            if (!anchor) continue;

            const url = absolute(anchor.getAttribute('href'));
            if (seen.has(url)) continue;
            seen.add(url);
            songs.push({ title: anchor.textContent.trim(), url });
        }

        const covers = [...doc.querySelectorAll('#pageContent .albumImage a[href]')].map((a) => {
            const img = a.querySelector('img');
            return {
                full: absolute(a.getAttribute('href')),
                thumbnail: absolute(img?.getAttribute('src') || a.getAttribute('href')),
            };
        });

        return {
            url: albumUrl,
            slug: albumUrl.split('/').pop(),
            title: doc.querySelector('#pageContent > h2')?.textContent.trim() || doc.title,
            formats,
            covers,
            songs,
        };
    }

    async function readSongFiles(songUrl) {
        const response = await pageFetch(songUrl, { credentials: 'include' });
        if (!response.ok) {
            throw new Error(`HTTP ${response.status} while reading ${songUrl}`);
        }
        const doc = new DOMParser().parseFromString(await response.text(), 'text/html');

        // Skip links back to khinsider
        const files = {};
        for (const anchor of doc.querySelectorAll('#pageContent a[href]')) {
            let fileUrl;
            try {
                fileUrl = new URL(anchor.getAttribute('href'), songUrl);
            } catch {
                continue;
            }
            if (fileUrl.hostname === KHINSIDER_HOST) continue;

            const extension = fileUrl.pathname.split('.').pop().toLowerCase();
            if (AUDIO_EXTENSIONS.includes(extension) && !files[extension]) {
                files[extension] = fileUrl.href;
            }
        }
        return files;
    }

    async function mapWithConcurrency(items, limit, worker) {
        const results = new Array(items.length);
        let next = 0;
        const runners = Array.from({ length: Math.min(limit, items.length) }, async () => {
            while (next < items.length) {
                const index = next++;
                results[index] = await worker(items[index], index);
            }
        });
        await Promise.all(runners);
        return results;
    }

    function createPanel() {
        document.getElementById(PANEL_ID)?.remove();

        const host = document.createElement('div');
        host.id = PANEL_ID;
        host.style.cssText = 'position:fixed;right:16px;bottom:16px;z-index:2147483647;';
        const root = host.attachShadow({ mode: 'open' });
        root.innerHTML = `
            <style>
                .panel { font: 14px/1.4 system-ui, sans-serif; color: #f4f4f5; background: #18181b; border: 1px solid #3f3f46;
                         border-radius: 8px; padding: 12px 14px; width: 340px; box-shadow: 0 8px 24px rgba(0,0,0,.35); }
                .head { display: flex; justify-content: space-between; align-items: center; font-weight: 600; margin-bottom: 6px; }
                .close { background: none; border: 0; color: #a1a1aa; font-size: 18px; cursor: pointer; padding: 0 2px; }
                .status { color: #d4d4d8; white-space: pre-line; }
                .error { color: #fca5a5; }
                textarea { width: 100%; box-sizing: border-box; height: 90px; margin-top: 8px; background: #09090b; color: #e4e4e7;
                           border: 1px solid #3f3f46; border-radius: 6px; font: 11px monospace; }
                .actions { display: flex; gap: 8px; margin-top: 8px; }
                .actions button, .actions a { background: #f4f4f5; color: #18181b; border: 0; border-radius: 6px; padding: 6px 10px;
                           font: 600 13px system-ui, sans-serif; cursor: pointer; text-decoration: none; }
                [hidden] { display: none !important; }
            </style>
            <div class="panel">
                <div class="head"><span>KHID</span><button class="close" title="Close">&times;</button></div>
                <div class="status"></div>
                <div class="fallback" hidden>
                    <textarea readonly></textarea>
                    <div class="actions"><button class="copy">Copy data</button><a class="open" target="_blank" rel="noopener">Open KHID</a></div>
                </div>
            </div>`;
        root.querySelector('.close').addEventListener('click', () => host.remove());
        document.body.appendChild(host);

        const status = root.querySelector('.status');
        return {
            status(text, isError = false) {
                status.textContent = text;
                status.classList.toggle('error', isError);
            },
            showFallback(json, khidOrigin) {
                const fallback = root.querySelector('.fallback');
                const textarea = root.querySelector('textarea');
                textarea.value = json;
                root.querySelector('.open').href = khidOrigin + '/';
                root.querySelector('.copy').addEventListener('click', async () => {
                    textarea.select();
                    try {
                        await navigator.clipboard.writeText(json);
                    } catch {
                        document.execCommand('copy');
                    }
                    root.querySelector('.copy').textContent = 'Copied';
                });
                fallback.hidden = false;
            },
            closeSoon() {
                setTimeout(() => host.remove(), 6000);
            },
        };
    }

    function parseMessage(data) {
        if (typeof data !== 'string') return null;
        try {
            const message = JSON.parse(data);
            return message && typeof message.type === 'string' ? message : null;
        } catch {
            return null;
        }
    }

    async function khidImport(khidUrl) {
        const khidOrigin = new URL(khidUrl).origin;
        const panel = createPanel();

        if (!isAlbumPage(window.location)) {
            panel.status('Open an album page on downloads.khinsider.com, then try again.', true);
            return;
        }

        // Listen before opening the KHID tab
        let khidWindow = null;
        let resolveReady;
        const khidReady = new Promise((resolve) => { resolveReady = resolve; });
        let resolveResult;
        const khidResult = new Promise((resolve) => { resolveResult = resolve; });

        window.addEventListener('message', (event) => {
            if (event.origin !== khidOrigin) return;
            const message = parseMessage(event.data);
            if (!message) return;

            if (message.type === 'khid-ready') resolveReady(true);
            if (message.type === 'khid-imported') resolveResult({ ok: true });
            if (message.type === 'khid-error') resolveResult({ ok: false, message: message.message });
        });

        // Open KHID inside the click handler, otherwise the popup gets blocked
        khidWindow = window.open(khidOrigin + '/?import=1', '_blank');
        const send = (message) => khidWindow?.postMessage(JSON.stringify(message), khidOrigin);

        let payload;
        try {
            panel.status('Reading album page…');
            payload = readAlbumPage(document, window.location.href);
            if (payload.songs.length === 0) {
                throw new Error('No songs found on this page.');
            }

            let done = 0;
            const total = payload.songs.length;
            const fileLists = await mapWithConcurrency(payload.songs, SONG_PAGE_CONCURRENCY, async (song) => {
                const files = await readSongFiles(song.url);
                done++;
                panel.status(`Reading song pages… ${done}/${total}`);
                send({ type: 'khid-progress', done, total });
                return files;
            });
            payload.songs.forEach((song, index) => { song.files = fileLists[index]; });

            const missing = payload.songs.filter((song) => Object.keys(song.files).length === 0).length;
            if (missing === payload.songs.length) {
                throw new Error('No download links found on the song pages.');
            }
        } catch (error) {
            panel.status(`Import failed: ${error.message}`, true);
            send({ type: 'khid-abort', message: error.message });
            return;
        }

        const json = JSON.stringify(payload);
        const showFallback = (reason) => {
            panel.status(`${reason}\nCopy the data below and paste it into "Browser import" in KHID.`, true);
            panel.showFallback(json, khidOrigin);
        };

        if (!khidWindow) {
            showFallback('KHID could not be opened (popup blocked?).');
            return;
        }

        panel.status('Waiting for KHID…');
        const ready = await Promise.race([
            khidReady,
            new Promise((resolve) => setTimeout(() => resolve(false), KHID_READY_TIMEOUT)),
        ]);
        if (!ready) {
            showFallback(`KHID at ${khidOrigin} did not answer.`);
            return;
        }

        send({ type: 'khid-import', payload });
        panel.status('Sending to KHID…');

        const result = await Promise.race([
            khidResult,
            new Promise((resolve) => setTimeout(() => resolve({ ok: false, message: 'no answer from KHID' }), KHID_READY_TIMEOUT)),
        ]);
        if (result.ok) {
            panel.status(`Sent "${payload.title}" to KHID (${payload.songs.length} songs).`);
            panel.closeSoon();
        } else {
            showFallback(`KHID rejected the data: ${result.message}`);
        }
    }

    globalThis.khidImport = khidImport;
})();
