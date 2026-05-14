# Meshtastic Bot Modülleri

Bu depo, Meshtastic ağı üzerinde çalışan botumuz için eklentiler (modüller) içerir. İsteyen herkes bu depoyu çatallayarak (fork) yeni modüller geliştirebilir ve Pull Request (PR) gönderebilir.

## Nasıl Yeni Bir Modül Eklenir?

Yeni bir özellik eklemek çok kolaydır. Bu klasörün içine `modul_adi.js` şeklinde yeni bir dosya oluşturmanız yeterlidir. Bot sistemi, bu klasördeki tüm `.js` dosyalarını otomatik olarak tanır ve yükler.

### Modül Şablonu

Bir modül temel olarak şu yapıda olmalıdır:

```javascript
module.exports = {
    name: 'modulun_adi', // Modülünüzün kısa adı
    description: 'Bu modülün ne işe yaradığı', // Kısa açıklama
    
    // (Opsiyonel) Bot bir mesaj/komut aldığında bu fonksiyon çalışır
    run: async (message, utils) => {
        // message: Gelen mesajın metni (örn: "/ornek")
        // utils: Bot fonksiyonlarını kullanabilmeniz için yardımcı araçlar
        
        // utils.PREFIX: Botun ön eki (genellikle "/")
        const args = message.substring(utils.PREFIX.length).split(" ");
        const command = args[0].toLowerCase();

        // Eğer gelen komut bizim komutumuzsa işlemleri yap
        if (command === 'ornek') {
            utils.publishMessage(4294967295, "Örnek komut çalıştı!");
        }
    },

    // (Opsiyonel) Bot başlatıldığında YALNIZCA BİR KERE çalışır (Arka plan görevleri/zamanlayıcılar için)
    init: (utils) => {
        // Örn: Her 5 dakikada bir çalışacak bir arka plan görevi
        setInterval(() => {
            console.log("Arka plan görevi çalışıyor...");
            // utils.publishMessage(...)
        }, 300000);
    }
};
```

### Örnek: Otomatik Deprem Botu Yapımı

Sadece komutlara cevap veren değil, kendi kendine çalışan bir bot yapmak için `init` fonksiyonunu kullanabilirsiniz. Örneğin 4.0 üzeri depremleri otomatik bildiren `deprem.js` şu şekilde yazılır:

```javascript
const axios = require('axios');

module.exports = {
    name: 'deprem',
    description: '4.0 ve üzeri AFAD depremlerini otomatik bildirir',
    
    init: (utils) => {
        const MAGNITUDE_THRESHOLD = 4.0;
        let seenIds = new Set();
        let isFirstRun = true;

        const checkEarthquakes = async () => {
            try {
                const response = await axios.get("https://api.orhanaydogdu.com.tr/deprem/afad/live");
                const earthquakes = response.data.result || [];

                if (isFirstRun) {
                    earthquakes.forEach(eq => {
                        if (eq.earthquake_id) seenIds.add(eq.earthquake_id);
                    });
                    isFirstRun = false;
                    return; // İlk açılışta eski depremleri basma
                }

                const newEarthquakes = earthquakes.filter(eq => eq.earthquake_id && !seenIds.has(eq.earthquake_id));
                
                for (const eq of newEarthquakes.reverse()) {
                    seenIds.add(eq.earthquake_id);
                    
                    const mag = parseFloat(eq.mag || 0);
                    if (mag >= MAGNITUDE_THRESHOLD) {
                        const mesaj = `🚨 AFAD DEPREM 🚨\n📍 ${eq.title}\n📏 Büyüklük: ${mag}\n⏬ Derinlik: ${eq.depth} km`;
                        utils.publishMessage(4294967295, mesaj);
                        utils.sendDiscord(mesaj, "Deprem Bot", "AFAD");
                    }
                }
            } catch (error) {
                console.error("Hata:", error.message);
            }
        };

        // Her 2 dakikada bir kontrol et
        setInterval(checkEarthquakes, 120000);
        checkEarthquakes();
    }
};
```

## `utils` Objelesi Nedir?

Bot sistemi, modüllerinize işlerini kolaylaştırmak için bir `utils` objesi gönderir. Bu obje şunları içerir:

*   **`utils.PREFIX`**: Botun ayarlanmış ön eki (örn: `/`). Komutlarınızı kontrol ederken bunu kullanın.
*   **`utils.publishMessage(hedefId, mesajMetni)`**: Meshtastic ağına mesaj gönderir. 
    *   `4294967295` ID'si tüm ağa (broadcast) gönderim yapmak için kullanılır.
*   **`utils.sendDiscord(mesajMetni)`**: Eğer sunucu sahibi `.env` dosyasında Discord Webhook ayarlamışsa, bu mesajı ilgili Discord kanalına iletir.

## Geliştirmeye Katkıda Bulunma (Pull Request)

1. Bu repoyu kendi GitHub hesabınıza çatallayın (Fork).
2. Kendi modülünüzü `.js` dosyası olarak ekleyin.
3. Kendi reponuza commit edip pushlayın.
4. Bu repoya bir Pull Request (PR) açın.

PR'ınız onaylandığında, ana sunucu güncellenecek ve modülünüz ağda aktif olacaktır!
