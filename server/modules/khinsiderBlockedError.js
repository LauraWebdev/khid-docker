class KhinsiderBlockedError extends Error {
    constructor() {
        super('khinsider blocks requests from the KHID server. Import the album from your browser instead (extension or bookmarklet).');
    }
}

function isCloudflareChallenge(error) {
    return error.response?.headers?.['cf-mitigated'] === 'challenge';
}

module.exports = { KhinsiderBlockedError, isCloudflareChallenge };
