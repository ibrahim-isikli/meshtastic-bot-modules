const axios = require('axios');

module.exports = {
    name: 'deprem',
    description: '4.0 ve üzeri AFAD depremlerini otomatik bildirir',
    
    // Yalnızca komut geldiğinde manuel tetikleme (opsiyonel)
    run: async (message, utils) => {
        const args = message.substring(utils.PREFIX.length).split(" ");
        const command = args[0].toLowerCase();

        if (command === 'deprem') {
            utils.publishMessage(4294967295, "Deprem botu arka planda aktif çalışıyor. 4.0 ve üzeri depremler otomatik olarak bildirilecektir.");
        }
    },

    // Bot başlarken bir kez çalışan fonksiyon (Arka plan görevleri için)
    init: (utils) => {
        const MAGNITUDE_THRESHOLD = 4.0;
        const API_URL = "https://api.orhanaydogdu.com.tr/deprem/afad/live";
        
        let seenIds = new Set();
        let isFirstRun = true;

        const checkEarthquakes = async () => {
            try {
                const response = await axios.get(API_URL);
                const earthquakes = response.data.result || [];

                if (earthquakes.length === 0) return;

                // İlk çalıştırmada eski depremleri "görüldü" olarak işaretle ki hepsini birden basmasın
                if (isFirstRun) {
                    earthquakes.forEach(eq => {
                        if (eq.earthquake_id) seenIds.add(eq.earthquake_id);
                    });
                    isFirstRun = false;
                    console.log("[Deprem Bot] Başlangıç verileri çekildi. Yeni depremler bekleniyor...");
                    return;
                }

                // Gördüğümüz ID'lerde olmayan YENİ depremleri bul
                const newEarthquakes = earthquakes.filter(eq => eq.earthquake_id && !seenIds.has(eq.earthquake_id));
                
                // Kronolojik sırayla atmak için listeyi ters çeviriyoruz (eskiden yeniye)
                for (const eq of newEarthquakes.reverse()) {
                    seenIds.add(eq.earthquake_id); // Görüldü olarak işaretle
                    
                    const mag = parseFloat(eq.mag || 0);

                    // Eşiği geçen bir depremse ağa bildir
                    if (mag >= MAGNITUDE_THRESHOLD) {
                        const title = eq.title || "Bilinmeyen Konum";
                        const depth = eq.depth || "0";
                        const date_time = eq.date_time || "";
                        
                        let lat = null;
                        let lon = null;
                        
                        try {
                            if (eq.geojson && eq.geojson.coordinates && eq.geojson.coordinates.length === 2) {
                                lon = eq.geojson.coordinates[0];
                                lat = eq.geojson.coordinates[1];
                            }
                        } catch(e) {}

                        const mapLink = (lat && lon) ? `📍 Harita: https://www.google.com/maps?q=${lat},${lon}` : '';

                        // AFAD bildirim metnini hazırla
                        const mesaj = `🚨 AFAD DEPREM 🚨\n📍 Konum: ${title}\n📏 Büyüklük: ${mag}\n⏬ Derinlik: ${depth} km\n⏱️ Tarih: ${date_time}\n${mapLink}`.trim();
                        
                        // Meshtastic ağına gönder
                        utils.publishMessage(4294967295, mesaj);
                        
                        // Discord'a gönder
                        utils.sendDiscord(mesaj, "Deprem Bot", "AFAD");
                    }
                }

            } catch (error) {
                console.error("[Deprem Modülü] API hatası:", error.message);
            }
        };

        // Her 2 dakikada (120000 ms) bir AFAD API'sini kontrol et
        setInterval(checkEarthquakes, 120000);
        
        // İlk verileri hemen çek
        checkEarthquakes();
    }
};
