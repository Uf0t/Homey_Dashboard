const statusEl = document.getElementById("status");

document.querySelectorAll("button.tile").forEach((btn) => {
    btn.addEventListener("click", () => triggerWebhook(btn.dataset.event, btn));
});

function setStatus(message) {
    const statusEl = document.getElementById('status');
    if (statusEl) {
        statusEl.textContent = message;
    }
}

async function triggerWebhook(eventName, btn) {
    if (!eventName || eventName === 'null') return;

    // Visuell klickpuls
    btn.classList.remove('tile-triggered');
    void btn.offsetWidth;
    btn.classList.add('tile-triggered');

    setStatus(`Skickar "${eventName}"...`);

    try {
        const url = `http://${CONFIG.HOMEY_IP}/webhook?event=${encodeURIComponent(eventName)}`;
        const res = await fetch(url);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);

        btn.classList.toggle('is-active');
        setStatus(`Triggade "${eventName}"`);
    } catch (err) {
        setStatus(`Fel vid anrop: ${err.message}`);
    }
}



/**
 * Knapphantering och Homey-logik
 */
function initTiles() {
    const statusEl = document.getElementById('status');

    document.querySelectorAll('.tile').forEach((tile) => {
        tile.addEventListener('click', () => {
            const eventName = tile.dataset.event;
            tile.classList.toggle('is-on');

            tile.classList.remove('tile-triggered');
            void tile.offsetWidth;
            tile.classList.add('tile-triggered');

            if (statusEl && eventName) {
                const isOn = tile.classList.contains('is-on');
                statusEl.textContent = `Event: ${eventName} (${isOn ? 'På' : 'Av'})`;
            }

            // Lägg in ditt Homey-anrop här, t.ex.:
            // fetch(`https://webhook.homey.app/DIN-HOMEY-ID/${eventName}`);
        });
    });
}

document.addEventListener('DOMContentLoaded', () => {
    ButtonEditor.init();
});