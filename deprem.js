const axios = require('axios');

const API_URL = "https://api.orhanaydogdu.com.tr/deprem/afad/live";
const MAGNITUDE_THRESHOLD = 4.0;

function formatEarthquakeShort(eq, prefix = "🚨 AFAD DEPREM") {
    const title = eq.title || "Bilinmeyen Konum";
    const mag = eq.mag || "0.0";
    const depth = eq.depth || "0";
    const dateTime = eq.date_time || "";
    const time = dateTime.split(" ")[1] || "";

    // Veritabanı limitine takılmaması için (191 karakter) çok kısa tutuyoruz
    return `${prefix}\n📍 ${title}\n📊 Büyüklük: ${mag} (M)\n⏬ Derinlik: ${depth}km\n⏱️ Saat: ${time}`.trim();
}

module.exports = {
    name: 'deprem',
    description: 'AFAD depremlerini bildirir',
    
    run: async (message, utils) => {
        console.log(`[Deprem] Gelen mesaj: ${message}`);
        const args = message.substring(utils.PREFIX.length).split(" ");
        const command = args[0].toLowerCase();

        if (command === 'deprem') {
            console.log("[Deprem] Komut algılandı, veriler çekiliyor...");
            try {
                const response = await axios.get(API_URL);
                const earthquakes = response.data.result || [];
                if (earthquakes.length > 0) {
                    const latest = earthquakes[0];
                    const msg = formatEarthquakeShort(latest, "🔍 En Son Deprem:");
                    utils.publishMessage(4294967295, msg);
                    utils.sendDiscord(msg, "Deprem Bot", "AFAD");
                }
            } catch (err) {
                console.error("[Deprem Modülü] Manuel sorgu hatası:", err.message);
            }
        }
    },

    init: (utils) => {
        let seenIds = new Set();
        let isFirstRun = true;

        const checkEarthquakes = async () => {
            try {
                const response = await axios.get(API_URL);
                const earthquakes = response.data.result || [];

                if (earthquakes.length === 0) return;

                if (isFirstRun) {
                    earthquakes.forEach(eq => {
                        if (eq.earthquake_id) seenIds.add(eq.earthquake_id);
                    });
                    isFirstRun = false;
                    return;
                }

                const newEarthquakes = earthquakes.filter(eq => eq.earthquake_id && !seenIds.has(eq.earthquake_id));
                
                for (const eq of newEarthquakes.reverse()) {
                    seenIds.add(eq.earthquake_id);
                    const mag = parseFloat(eq.mag || 0);

                    if (mag >= MAGNITUDE_THRESHOLD) {
                        const mesaj = formatEarthquakeShort(eq);
                        utils.publishMessage(4294967295, mesaj);
                        utils.sendDiscord(mesaj, "Deprem Bot", "AFAD");
                    }
                }

            } catch (error) {
                console.error("[Deprem Modülü] API hatası:", error.message);
            }
        };

        setInterval(checkEarthquakes, 120000);
        checkEarthquakes();
    }
};
