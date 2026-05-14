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
    
    // Bot bir mesaj aldığında bu fonksiyon çalışır
    run: async (message, utils) => {
        // message: Gelen mesajın metni (örn: "/deprem")
        // utils: Bot fonksiyonlarını kullanabilmeniz için yardımcı araçlar
        
        // utils.PREFIX: Botun ön eki (genellikle "/")
        const args = message.substring(utils.PREFIX.length).split(" ");
        const command = args[0].toLowerCase();

        // Eğer gelen komut bizim komutumuzsa işlemleri yap
        if (command === 'komut_adi') {
            // ... işlemler ...
        }
    }
};
```

### Örnek: Deprem Modülü Yapımı

Diyelim ki ağdaki kullanıcıların son depremleri görebilmesi için bir `/deprem` komutu yapmak istiyorsunuz. `deprem.js` adında bir dosya oluşturup içine şu kodları yazabilirsiniz:

```javascript
const axios = require('axios');

module.exports = {
    name: 'deprem',
    description: 'Son depremleri gösterir',
    
    run: async (message, utils) => {
        const args = message.substring(utils.PREFIX.length).split(" ");
        const command = args[0].toLowerCase();

        // Eğer kullanıcı "/deprem" yazdıysa
        if (command === 'deprem') {
            try {
                // Kandilli veya AFAD API'sinden veri çek
                const response = await axios.get('https://api.ornekdeprem.com/son-depremler');
                const sonDeprem = response.data[0]; 
                
                const mesaj = `Son Deprem: ${sonDeprem.lokasyon} - Büyüklük: ${sonDeprem.siddet} - Derinlik: ${sonDeprem.derinlik}km`;
                
                // Meshtastic ağına mesajı gönder (4294967295 = Herkese / Broadcast)
                utils.publishMessage(4294967295, mesaj);
                
                // Eğer Discord entegrasyonu açıksa Discord'a da gönder
                utils.sendDiscord(mesaj);
                
            } catch (error) {
                console.error("Deprem verisi çekilirken hata oluştu:", error.message);
            }
        }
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
