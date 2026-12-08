const express = require('express');
const {saveImport, InvalidImportError} = require("../../modules/importStore");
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

module.exports = router;
