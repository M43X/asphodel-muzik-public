# ASPHODEL MÜZİK — MicUp

> **ASPHODEL** resmi projesi · **Designed By STA** · Bu depoda gerçek token bulunmaz.

ASPHODEL müzik botunun **MicUp** için hazırlanmış sürümü. Ses, `ffmpeg → PCM → @livekit/rtc-node` hattıyla MicUp altyapısında çalışır.

**Discord botu değildir.** Discord API'sine bağlanılmaz; `discord.js` yalnızca MicUp REST/gateway adreslerine yönlendirilmiş komut ve buton (message component) katmanı olarak kullanılır. Davet ve medya adresleri `micup.gg` / `media.micup.gg` üzerindedir.

---

## Özellikler

- 29 prefix komutu; embed'ler, butonlar, kuyruk/kitaplık/filtre arayüzü
- LiveKit tabanlı ses katılımı ve PCM yayını
- Şimdi çalıyor paneli: ileri/geri, duraklat, geç, döngü, karıştır, ses, kuyruk, yenile butonları
- Bassboost, nightcore, slowed, speed-up, reverse, 3D, surround gibi ffmpeg filtreleri
- Kuyruk, otomatik çalma, arama ve şarkı sözü komutları

---

## Gereksinimler

- Node.js **18+**
- Sistemde `ffmpeg`
- Yerel `bin/yt-dlp` (GitHub sürümünde ikili dosya dahil edilmez; `bin/` altına kendiniz ekleyin)
- MicUp uygulaması ve bot token'ı
- MicUp uygulama ayarlarında **Mesaj içeriği (MessageContent)** niyeti açık olmalı; kapalıysa gateway `4014` ile kapanır
- Botun ses kanalında **Bağlan**, **Görüntüle** ve **Konuş** izinleri olmalı

---

## Kurulum

```bash
git clone https://github.com/M43X/asphodel-muzik-public.git
cd asphodel-muzik-public
npm install
cp .env.example .env
npm start
```

`.env` örneği:

```env
TOKEN=MICUP_BOT_TOKENINIZ
PREFIX=!
SAHIP_ID=MICUP_KULLANICI_IDINIZ
```

`MICUP_TOKEN` değişkeni de geriye uyumlu olarak okunur. Token'ı yalnızca `.env` içinde tutun; depoya eklemeyin.

---

## MicUp'ta bot oluşturma

1. MicUp → **Ayarlar → Uygulamalar → Yeni uygulama**.
2. Botu oluşturun ve token'ı `.env` içine yazın. Discord token'ı MicUp'ta çalışmaz.
3. **Ayrıcalıklı ağ geçidi niyetlerinden Message Content** niyetini açın. GuildMembers/GuildPresences gerekli değildir.
4. Davet bağlantısı (izinler `3169280` = bağlan + konuş + görüntüle + mesaj gönder + embed + geçmişi oku):

```text
https://micup.gg/oauth2/authorize?client_id=UYGULAMA_ID&scope=bot&permissions=3169280
```

`!davet` komutu bu bağlantıyı kendi uygulama ID'nizle üretir.

---

## Ses katmanı

- Gateway op 4 → `VOICE_SERVER_UPDATE` → `endpoint`/`token` ile LiveKit odasına bağlanma → PCM ses izi yayını
- Ayrılma op 4, `channel_id: null` ile yapılır
- Filtreler ffmpeg `-af` zinciriyle uygulanır; aç/kapat sırasında kısa gecikme olabilir
- Ses seviyesi PCM örnekleme çarpanıyla ayarlanır (0–150)
- `!autoplay`, MicUp'ta öneri API'si olmadığı için kuyruk döngüsü gibi çalışır
- Stage kanalları ve `setSuppressed` MicUp'ta yoktur; ilgili mantık kaldırılmıştır

---

## Komutlar

`!help` komutları kategori bazında listeler. Öne çıkanlar:

`play`, `join`, `leave`, `pause`, `resume`, `skip`, `previous`, `replay`, `volume`, `queue`, `nowplaying`, `loop`, `loopqueue`, `autoplay`, `shuffle`, `lyrics`, `help`, `davet`, `restart`, `filtre-liste`, `filtre`, `reset`, `3d`, `bassboost`, `echo`, `slowed`, `speed-up`, `reverse`, `surround`.

Prefix `.env` içinden değiştirilebilir.

---

## Bilinen sınırlar

- Bot prefix tabanlıdır; slash komutları yoktur
- Buton panelleri MicUp'ın desteklediği message component yapısını kullanır
- YouTube/Spotify/SoundCloud çözümlemesi yerel `bin/yt-dlp` gerektirir; yaş/giriş/telif kısıtları kaynağa bağlıdır
- GitHub sürümünde `bin/yt-dlp` ve ikili bağımlılıklar dahil değildir

---

## Proje yapısı

```text
asphodel-muzik-public/
├─ bott.js          # ana istemci, MicUp REST/gateway
├─ index.js         # giriş noktası
├─ maintenance.js   # bakım modu
├─ komutlar/        # prefix komutları
├─ events/          # gateway olayları
├─ handlers/        # etkileşim ve mesaj işleyicileri
├─ micup/           # REST/gateway ve LiveKit ses katmanı
├─ structures/      # kuyruk, parça ve ortak yapılar
└─ bin/             # yerel yt-dlp (depoda yok, kullanıcı ekler)
```

---

## Güvenlik ve gizlilik

Sırlar için [SECURITY.md](./SECURITY.md), veri işleme uygulamaları için [PRIVACY.md](./PRIVACY.md) dosyasına bakın. `.env` ve `bin/` girdileri `.gitignore` ile dışlanmıştır.

Gizlilik politikası bağlantısı: <https://github.com/M43X/asphodel-muzik-public/blob/main/PRIVACY.md>

## Lisans

MIT — bkz. [LICENSE](./LICENSE) ve [License.md](./License.md).

---

© 2026 ASPHODEL · **Designed By STA**
