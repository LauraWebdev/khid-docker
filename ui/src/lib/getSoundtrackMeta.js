import {API_BASE_URL} from "../../env.js";

export class KhinsiderBlockedError extends Error {}

async function getSoundtrackMeta(urlOrSlug) {
    let response = await fetch(API_BASE_URL + '/api/soundtrack/', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            urlOrSlug: urlOrSlug,
        })
    });
    let json = await response.json();

    if (json?.status === 200) {
        return json.data;
    }
    if (json?.status === 403) {
        throw new KhinsiderBlockedError(json.message);
    }
    return false;
}

export default getSoundtrackMeta;
