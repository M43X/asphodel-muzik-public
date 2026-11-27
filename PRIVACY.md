# Gizlilik Politikası — ASPHODEL MÜZİK (MicUp)

**Son güncelleme:** 28.11.2026  
**Sahip:** ASPHODEL · **Designed By STA**

Bu metin, [asphodel-muzik-public](https://github.com/M43X/asphodel-muzik-public) deposunda yayımlanan MicUp müzik botunun veri işleme uygulamalarını açıklar ve 6698 sayılı KVKK'nın 10. maddesi kapsamında aydınlatma metni niteliğindedir. Bu bot **Discord API'sini kullanmaz**; MicUp REST/gateway ve LiveKit altyapısında çalışır. MicUp platformunun kendi gizlilik politikası ayrıca geçerlidir.

**Veri sorumlusu:** ASPHODEL (bot sahibi). İletişim: aşağıdaki GitHub Issues adresi.

## 1. İşlenen veriler

Bot, komutlarınızı yerine getirmek için yalnızca aşağıdaki verileri işler:

- **Kimlik bilgileri:** MicUp kullanıcı ID'si ve kullanıcı adı/etiketi (komutları kimin kullandığını kaydetmek ve sahip-only `restart` komutunu doğrulamak için).
- **Sunucu bilgileri:** Sunucu ID'si, komutun yazıldığı kanal ID'si ve ses kanalı bağlantı bilgileri.
- **Ses oturumu verileri:** LiveKit odası için geçici `endpoint`, `token` ve `connection_id` değerleri. Bunlar yalnızca bağlantı süresince bellekte tutulur.
- **Müzik verileri:** Arama terimleriniz, URL'ler, parça başlığı/sanatçı/süre gibi metadata ve kuyruk sırası.
- **Tanılama kayıtları:** Komut adı, kullanıcı etiketi, sunucu ID'si ve hata mesajları işletmenin konsoluna (`stdout`) yazılır.

Bot **kalıcı bir kullanıcı veritabanı tutmaz**, çerez kullanmaz, analiz veya reklam izlemesi yapmaz.

Hukuki sebepler: müzik çalma ve komutların yerine getirilmesi **sözleşmenin kurulması/ifası (KVKK m.5/2-c)**; hata ayıklama, güvenlik ve kötüye kullanımın önlenmesi **meşru menfaat (KVKK m.5/2-f)** kapsamındadır.

### Toplanmayan veriler

- Ses kanalındaki konuşmalar **kaydedilmez, dinlenmez veya analiz edilmez**; yalnızca PCM ses akışı anlık olarak iletilir.
- Özel mesajlar (DM) okunmaz veya saklanmaz.
- Ödeme, kart veya banka bilgisi alınmaz.
- Reklam çerezi, izleme pikseli veya üçüncü taraf analiz aracı kullanılmaz.

## 2. Kullanım amaçları

- Müzik çalma, kuyruk yönetimi, filtreler ve kontrol butonlarını çalıştırmak
- Komutlara doğru yanıt vermek ve yetkili/sahip kontrollerini yapmak
- Hataları ayıklamak ve botun güvenli çalışmasını sağlamak

Verileriniz satılmaz, pazarlamada kullanılmaz veya izinsiz üçüncü taraflara aktarılmaz.

## 3. Üçüncü taraflar

Ses ve arama akışı sırasında veriler şu hizmetlere iletilir:

- **MicUp** (`micup.gg`) — REST/gateway, OAuth2 ve medya altyapısı
- **LiveKit** — ses odası ve PCM ses akışı
- **yt-dlp** üzerinden erişilen kaynaklar (ör. YouTube, Spotify, SoundCloud) — parça arama ve ses çözümleme

Bu hizmetlerin kendi gizlilik politikaları geçerlidir. Bot, bunlara ek bir takipçi veya reklam aracı eklemez.

## 4. Saklama süresi

- Kuyruk, arama sonuçları ve ses oturumu verileri **bellekte** tutulur; parça/kuyruk bitince veya bot yeniden başlatılınca silinir.
- Konsol kayıtları uygulama tarafından kalıcı bir dosyaya yazılmaz; saklanıp saklanmayacağı botu çalıştıran sunucunun log ayarlarına bağlıdır.
- `.env` ve token gibi sırlar depoda yer almaz; yerel ortamda tutulur.

## 5. Güvenlik

- Token yalnızca `.env` içinde saklanır; kaynak koda veya depoya yazılmaz.
- Komut yetkileri ve sahip kontrolü sunucu tarafında yapılır.
- Filtre ve kuyruk komutları için kullanıcının botla aynı ses kanalında olması zorunludur.
- Bot açık kaynaklıdır; kod [GitHub](https://github.com/M43X/asphodel-muzik-public) üzerinden denetlenebilir.

## 6. Haklarınız ve iletişim

Kişisel verilerinizin işlenmesiyle ilgili bir talebiniz varsa veya bu politika hakkında sorunuz varsa, lütfen deponun **Issues** bölümünden ASPHODEL yöneticilerine ulaşın:  
<https://github.com/M43X/asphodel-muzik-public/issues>

Gizli bilgilerinizi herkese açık bir issue'ya yazmayın; genel bir açıklama bırakıp özel iletişim isteyin. Veri erişimi, düzeltme ve silme talepleriniz en geç **30 gün** içinde ücretsiz olarak sonuçlandırılır.

Resmi bot doğrulama başvuruları MicUp tarafından `bots@micup.gg` adresinden alınır; bu politika bağlantısını başvuruda birlikte iletebilirsiniz.

## 7. Değişiklikler

Bu politika gerektiğinde güncellenir. Değişiklikler bu depoda yayımlanır ve başlıktaki "Son güncelleme" tarihi yenilenir.

---

© 2026 ASPHODEL · **Designed By STA**
