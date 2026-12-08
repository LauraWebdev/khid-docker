// Builds the extension zips and the bookmarklet with the KHID URL baked in
const fs = require("node:fs");
const path = require("node:path");
const { zipSync, strToU8 } = require("fflate");
const { version } = require("../package.json");

const EXTENSION_DIR = path.join(__dirname, "..", "..", "extension");
const BROWSERS = ["chrome", "firefox"];

const ALBUM_PAGES = "https://downloads.khinsider.com/game-soundtracks/album/*";
const NAME = "KHID - Send to KHInsider Downloader";
const DESCRIPTION = "Adds a \"Send to KHID\" button to khinsider album pages and hands the album to your KHID server.";

function readExtensionFile(name) {
    return fs.readFileSync(path.join(EXTENSION_DIR, name));
}

function getManifest(browser) {
    const contentScripts = [{
        matches: [ALBUM_PAGES],
        js: ["config.js", "khid-import.js", "content.js"],
        run_at: "document_idle",
    }];

    if (browser === "firefox") {
        // Manifest V2, so Firefox doesn't ask for extra permissions
        return {
            manifest_version: 2,
            name: NAME,
            version,
            description: DESCRIPTION,
            content_scripts: contentScripts,
            browser_specific_settings: {
                gecko: { id: "khid-importer@khid-docker", strict_min_version: "115.0" },
            },
        };
    }

    return {
        manifest_version: 3,
        name: NAME,
        version,
        description: DESCRIPTION,
        content_scripts: contentScripts,
    };
}

function buildExtensionZip(browser, khidUrl) {
    if (!BROWSERS.includes(browser)) {
        throw new Error(`Unknown browser: ${browser}`);
    }

    const files = {
        "manifest.json": strToU8(JSON.stringify(getManifest(browser), null, 2)),
        "config.js": strToU8(`globalThis.KHID_URL = ${JSON.stringify(khidUrl)};\n`),
        "khid-import.js": readExtensionFile("khid-import.js"),
        "content.js": readExtensionFile("content.js"),
    };
    return Buffer.from(zipSync(files, { level: 9 }));
}

function buildBookmarklet(khidUrl) {
    const script = `(function(){${readExtensionFile("khid-import.js").toString("utf8")}\n`
        + `globalThis.khidImport(${JSON.stringify(khidUrl)});})();`;
    return `javascript:${encodeURIComponent(script)}`;
}

// Use PUBLIC_URL or the URL of the request
function getKhidUrl(req) {
    const configured = process.env.PUBLIC_URL;
    const candidate = configured ? configured : `${req.protocol}://${req.get("host")}`;
    const url = new URL(candidate);
    if (url.protocol !== "http:" && url.protocol !== "https:") {
        throw new Error(`Invalid KHID URL: ${candidate}`);
    }
    return url.origin;
}

module.exports = { BROWSERS, buildExtensionZip, buildBookmarklet, getKhidUrl };
