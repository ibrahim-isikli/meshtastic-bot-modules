const axios = require('axios');

const API_URL = "https://api.orhanaydogdu.com.tr/deprem/afad/live";
const MAGNITUDE_THRESHOLD = 4.0;

function formatEarthquakeMessage(eq, prefix = "🚨 AFAD DEPREM 🚨") {
    const title = eq.title || "Bilinmeyen Konum";
    const mag = eq.mag || "0.0";
    const depth = eq.depth || "0";
    const dateTime = eq.date_time || "";
    
    // Tarih ve saat ayırma (boşluk varsa)
    const parts = dateTime.split(" ");
    const date = parts[0] || "";
    const time = parts[1] || "";

    let lat = "";
    let lon = "";
    try {
        if (eq.geojson && eq.geojson.coordinates && eq.geojson.coordinates.length === 2) {
            lon = eq.geojson.coordinates[0];
            lat = eq.geojson.coordinates[1];
        }
    } catch(e) {}

    const coords = (lat && lon) ? `${lat}, ${lon}` : "Bilinmiyor";
    const mapLink = (lat && lon) ? `📍 Harita: https://www.google.com/maps?q=${lat},${lon}` : '';

    return `${prefix}\n${title} - M${mag}\n---------------------\nTarih: ${date}\nSaat: ${time}\nBüyüklük: ${mag}\nDerinlik: ${depth} km\nKoordinatlar: ${coords}\n${mapLink}`.trim();
}

module.exports = {
    name: 'deprem',
    description: 'AFAD depremlerini otomatik ve manuel bildirir',
    
    run: async (message, utils) => {
        const args = message.substring(utils.PREFIX.length).split(" ");
        const command = args[0].toLowerCase();

        if (command === 'deprem') {
            try {
                const response = await axios.get(API_URL);
                const earthquakes = response.data.result || [];
                if (earthquakes.length > 0) {
                    const latest = earthquakes[0];
                    const msg = formatEarthquakeMessage(latest, "🔍 Kayıtlara göre en son deprem:");
                    utils.publishMessage(4294967295, msg);
                } else {
                    utils.publishMessage(4294967295, "⚠️ Şu anda deprem verisi alınamadı.");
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
                    console.log("[Deprem Bot] Başlangıç verileri çekildi. Yeni depremler bekleniyor...");
                    return;
                }

                const newEarthquakes = earthquakes.filter(eq => eq.earthquake_id && !seenIds.has(eq.earthquake_id));
                
                for (const eq of newEarthquakes.reverse()) {
                    seenIds.add(eq.earthquake_id);
                    
                    const mag = parseFloat(eq.mag || 0);

                    if (mag >= MAGNITUDE_THRESHOLD) {
                        const mesaj = formatEarthquakeMessage(eq);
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
