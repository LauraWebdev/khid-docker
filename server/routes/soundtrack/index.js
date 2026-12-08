const express = require('express');
const {getSoundtrackMeta} = require("../../modules/getSoundtrackMeta");
const {getSoundtrackCovers} = require("../../modules/getSoundtrackCovers");
const {KhinsiderBlockedError} = require("../../modules/khinsiderBlockedError");
const Router = express.Router;

const router = new Router();

router.get('/', (req, res) => {
    res.json({
        status: 200,
    });
});

router.post('/', async (req, res) => {
    if (typeof req.body?.urlOrSlug !== 'string') {
        return res.json({
            status: 400,
            message: '`urlOrSlug` is required'
        });
    }

    try {
        const soundtrackMeta = await getSoundtrackMeta(req.body.urlOrSlug);
        res.json({
            status: 200,
            data: soundtrackMeta
        });
    } catch (error) {
        if (error instanceof KhinsiderBlockedError) {
            return res.json({
                status: 403,
                message: error.message
            });
        }
        throw error;
    }
});

router.post('/covers', async (req, res) => {
    if (typeof req.body?.urlOrSlug !== 'string') {
        return res.json({
            status: 400,
            message: '`urlOrSlug` is required'
        });
    }

    try {
        const soundtrackCovers = await getSoundtrackCovers(req.body.urlOrSlug);
        res.json({
            status: 200,
            data: soundtrackCovers
        });
    } catch (error) {
        if (error instanceof KhinsiderBlockedError) {
            return res.json({
                status: 403,
                message: error.message
            });
        }
        throw error;
    }
});

module.exports = router;