// Albums imported from the browser, kept in memory by slug
const ALBUM_URL_PATTERN = /^https:\/\/downloads\.khinsider\.com\/game-soundtracks\/album\/([^/?#]+)$/;
const SONG_URL_PATTERN = /^https:\/\/downloads\.khinsider\.com\/game-soundtracks\/album\//;
const FORMAT_PATTERN = /^[a-z0-9]{1,8}$/;
const MAX_ENTRIES = 50;
const MAX_SONGS = 2000;
const TTL_MS = 24 * 60 * 60 * 1000;

const imports = new Map();

class InvalidImportError extends Error {}

function isWebUrl(value) {
    if (typeof value !== 'string' || value.length > 2048) return false;
    try {
        const url = new URL(value);
        return url.protocol === 'https:' || url.protocol === 'http:';
    } catch {
        return false;
    }
}

function requireString(value, name, maxLength = 500) {
    if (typeof value !== 'string' || value.trim() === '' || value.length > maxLength) {
        throw new InvalidImportError(`\`${name}\` must be a non-empty string`);
    }
    return value.trim();
}

function normalizeImport(body) {
    if (!body || typeof body !== 'object') {
        throw new InvalidImportError('Body must be a JSON object');
    }

    const url = requireString(body.url, 'url', 2048).replace(/\/$/, '');
    const match = url.match(ALBUM_URL_PATTERN);
    if (!match) {
        throw new InvalidImportError('`url` must be a downloads.khinsider.com album URL');
    }

    const formats = Array.isArray(body.formats)
        ? body.formats.filter((format) => typeof format === 'string' && FORMAT_PATTERN.test(format))
        : [];

    const covers = Array.isArray(body.covers)
        ? body.covers
            .filter((cover) => cover && isWebUrl(cover.full) && isWebUrl(cover.thumbnail))
            .map((cover) => ({ full: cover.full, thumbnail: cover.thumbnail }))
        : [];

    if (!Array.isArray(body.songs) || body.songs.length === 0 || body.songs.length > MAX_SONGS) {
        throw new InvalidImportError(`\`songs\` must be a list of 1 to ${MAX_SONGS} songs`);
    }
    const songs = body.songs.map((song, index) => {
        if (!song || typeof song !== 'object') {
            throw new InvalidImportError(`Song ${index + 1} is not an object`);
        }
        if (typeof song.url !== 'string' || !SONG_URL_PATTERN.test(song.url)) {
            throw new InvalidImportError(`Song ${index + 1} has no khinsider song URL`);
        }
        const files = {};
        for (const [format, fileUrl] of Object.entries(song.files ?? {})) {
            if (FORMAT_PATTERN.test(format) && isWebUrl(fileUrl)) {
                files[format] = fileUrl;
            }
        }
        return {
            title: requireString(song.title, `songs[${index}].title`),
            url: song.url,
            files,
        };
    });

    return {
        url,
        slug: match[1],
        title: requireString(body.title, 'title'),
        formats,
        covers,
        songs,
    };
}

function pruneExpired() {
    const now = Date.now();
    for (const [slug, entry] of imports) {
        if (now - entry.importedAt > TTL_MS) imports.delete(slug);
    }
}

function saveImport(body) {
    const album = normalizeImport(body);

    pruneExpired();
    imports.delete(album.slug);
    imports.set(album.slug, { album, importedAt: Date.now() });
    while (imports.size > MAX_ENTRIES) {
        imports.delete(imports.keys().next().value);
    }

    console.log(`[ImportStore] Imported "${album.title}" (${album.songs.length} songs)`);
    return album;
}

function getImport(slug) {
    pruneExpired();
    return imports.get(slug)?.album ?? null;
}

module.exports = { saveImport, getImport, InvalidImportError };
