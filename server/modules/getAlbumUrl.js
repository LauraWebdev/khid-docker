const ALBUM_URL_PREFIX = "https://downloads.khinsider.com/game-soundtracks/album/";

function getAlbumUrl(urlOrSlug) {
    const value = urlOrSlug.trim().split(/[?#]/)[0].replace(/\/$/, "");
    return value.startsWith("https://downloads.khinsider.com")
        ? value
        : `${ALBUM_URL_PREFIX}${value}`;
}

function getAlbumSlug(urlOrSlug) {
    return getAlbumUrl(urlOrSlug).replace(ALBUM_URL_PREFIX, "");
}

module.exports = { getAlbumUrl, getAlbumSlug };
