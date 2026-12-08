const express = require('express');
const {saveImport, InvalidImportError} = require("../../modules/importStore");
const {BROWSERS, buildExtensionZip, buildBookmarklet, getKhidUrl} = require("../../modules/browserImporter");
const Router = express.Router;

const router = new Router();

// Save an album sent from the browser
router.post('/', (req, res) => {
    try {
        const album = saveImport(req.body);
        res.json({
            status: 200,
            data: {
                slug: album.slug,
                title: album.title,
                songs: album.songs.length,
            }
        });
    } catch (error) {
        if (error instanceof InvalidImportError) {
            return res.json({
                status: 400,
                message: error.message
            });
        }
        throw error;
    }
});

router.get('/bookmarklet', (req, res) => {
    res.json({
        status: 200,
        data: {
            href: buildBookmarklet(getKhidUrl(req)),
        }
    });
});

router.get('/extension/:browser', (req, res) => {
    const browser = req.params.browser;
    if (!BROWSERS.includes(browser)) {
        return res.status(404).json({
            status: 404,
            message: `Unknown browser, use one of: ${BROWSERS.join(', ')}`
        });
    }

    const zip = buildExtensionZip(browser, getKhidUrl(req));
    res.set('Content-Type', 'application/zip');
    res.attachment(`khid-extension-${browser}.zip`);
    res.send(zip);
});

module.exports = router;
