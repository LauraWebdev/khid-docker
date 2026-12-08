// Adds a "Send to KHID" button to album pages
// KHID_URL is set in config.js
(function () {
    'use strict';

    const heading = document.querySelector('#pageContent > h2');
    if (!heading || document.getElementById('khid-send-button')) return;

    const button = document.createElement('button');
    button.id = 'khid-send-button';
    button.type = 'button';
    button.textContent = 'Send to KHID';
    button.title = `Send this album to KHID at ${globalThis.KHID_URL}`;
    button.style.cssText = [
        'margin: 0 0 12px', 'padding: 6px 14px', 'border: 0', 'border-radius: 6px', 'cursor: pointer',
        'background: #18181b', 'color: #fafafa', 'font: 600 14px system-ui, sans-serif',
    ].join(';');
    button.addEventListener('click', () => globalThis.khidImport(globalThis.KHID_URL));

    heading.insertAdjacentElement('afterend', button);
})();
