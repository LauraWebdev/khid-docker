import {API_BASE_URL} from "../../env.js";

const KHINSIDER_ORIGIN = "https://downloads.khinsider.com";

async function importAlbum(album) {
    const response = await fetch(API_BASE_URL + '/api/import', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(album)
    });
    const json = await response.json();

    if (json?.status !== 200) {
        throw new Error(json?.message ?? `Import failed (HTTP ${response.status})`);
    }
    return json.data;
}

async function getBookmarkletHref() {
    const response = await fetch(API_BASE_URL + '/api/import/bookmarklet');
    const json = await response.json();
    return json?.data?.href ?? null;
}

function getExtensionDownloadUrl(browser) {
    return `${API_BASE_URL}/api/import/extension/${browser}`;
}

// Receive an album from the khinsider tab that opened this page
function listenForBrowserImport({ onProgress, onAlbum, onError }) {
    const opener = window.opener;
    if (!opener) {
        return false;
    }

    const reply = (message) => opener.postMessage(JSON.stringify(message), KHINSIDER_ORIGIN);

    window.addEventListener('message', async (event) => {
        if (event.origin !== KHINSIDER_ORIGIN || typeof event.data !== 'string') return;

        let message;
        try {
            message = JSON.parse(event.data);
        } catch {
            return;
        }

        if (message?.type === 'khid-progress') {
            onProgress(message.done, message.total);
        } else if (message?.type === 'khid-abort') {
            onError(message.message);
        } else if (message?.type === 'khid-import') {
            try {
                const imported = await importAlbum(message.payload);
                reply({ type: 'khid-imported' });
                await onAlbum(imported);
            } catch (error) {
                reply({ type: 'khid-error', message: error.message });
                onError(error.message);
            }
        }
    });

    reply({ type: 'khid-ready' });
    return true;
}

export { importAlbum, getBookmarkletHref, getExtensionDownloadUrl, listenForBrowserImport };
