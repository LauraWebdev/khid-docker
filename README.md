# KHInsider Downloader
## WebUI

![](./docs/screenshot.png)

A simple docker container & web UI to download media from downloads.khinsider.com

## Variables
| Variable        | Description                                              | Required | Default      |
|-----------------|----------------------------------------------------------|----------|--------------|
| OUTPUT_DIR      | The output directory for downloads. Can be a volume path | `no`     | Project root |
| REQUEST_TIMEOUT | Time until requests timeout                              | `no`     | 30 seconds   |
| PUBLIC_URL      | URL your browser uses to reach KHID, baked into the browser extension and bookmarklet | `no` | The URL you opened KHID with |

## Browser import
khinsider only serves its pages to real browsers (requests from servers get a Cloudflare challenge), so KHID reads albums through your browser:

1. Open the **Browser import** section in the KHID web UI.
2. Install the extension for Chrome / Edge or Firefox, or drag the bookmarklet to your bookmarks bar.
3. Open an album on downloads.khinsider.com and click **Send to KHID**. A KHID tab opens with the album loaded.

The browser reads the album page and the song pages. The audio files are then downloaded by the KHID server as before.
If the KHID tab can't be opened, the bookmarklet shows the album data with a **Copy data** button; paste it under **Paste album data** in KHID.

- **Chrome / Edge:** unzip, open `chrome://extensions`, enable Developer mode, click *Load unpacked* and select the folder.
- **Firefox:** open `about:debugging#/runtime/this-firefox`, click *Load Temporary Add-on…* and select the zip. Release Firefox only keeps signed add-ons after a restart; to install permanently, sign the zip as an unlisted add-on with your own addons.mozilla.org account (`web-ext sign --channel=unlisted`).

The extension and bookmarklet point at the KHID URL they were downloaded from (or `PUBLIC_URL`). Download them again if that URL changes.

## Docker Compose
```yaml
services:
  server:
    image: "ghcr.io/laurawebdev/khid-docker:latest"
    environment:
      NODE_ENV: production
      OUTPUT_DIR: "/output"
      REQUEST_TIMEOUT: 30000
    volumes:
      - "./path/for/your/downloads:/output"
    ports:
      - "8080:8080"
```