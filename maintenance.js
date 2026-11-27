/*
 * ASPHODEL - asphodel-muzik-micup
 * Official ASPHODEL project. All rights reserved.
 * Designed By STA
 */

const fs = require('fs');
const path = require('path');

// Miccup Botlar\Muzik Botu\asphodel-muzik-micup -> Miccup Botlar\deploy
const deployDir = path.resolve(__dirname, '..', '..', 'deploy');
const ownFlagPath = path.join(deployDir, 'maintenance-muzik.flag');

// Sadece bu bota ait bayrak geçerlidir; global bayrak kullanılmaz.
function isMaintenance() {
  try { return fs.existsSync(ownFlagPath); } catch { return false; }
}

/**
 * Bakım modunda bot çevrimiçi kalır, activity "Bakım modunda ⚙️" olur
 * ve komut/etkileşimler geçici olarak engellenir.
 */
function start(client) {
  let current = null;
  let interceptInstalled = false;

  const installInterceptor = () => {
    if (interceptInstalled) return;
    interceptInstalled = true;
    const original = client.emit.bind(client);
    client.emit = (event, ...args) => {
      if (isMaintenance() && (event === 'interactionCreate' || event === 'messageCreate')) {
        const value = args[0];
        try {
          if (event === 'interactionCreate' && value?.isRepliable && !value.replied && !value.deferred) {
            value.reply({ content: '⚙️ Bot bakım modunda, lütfen birazdan tekrar deneyin.', ephemeral: true }).catch(() => {});
          }
        } catch {}
        return false;
      }
      return original(event, ...args);
    };
  };

  const apply = async () => {
    if (!client.user) return;
    const active = isMaintenance();
    if (active === current) return;
    current = active;
    installInterceptor();
    try {
      if (active) {
        await client.user.setActivity('Bakım modunda ⚙️', { type: 4 });
        console.log('[BAKIM] Mod acildi: Bakım modunda ⚙️');
      } else {
        await client.user.setActivity(null);
        console.log('[BAKIM] Mod kapandi, komutlar aktif');
      }
    } catch (error) {
      console.error('[BAKIM] durum ayarlanamadi: ' + String(error && error.message || error).slice(0, 200));
    }
  };

  void apply();
  setInterval(() => { void apply(); }, 2000).unref();
}

module.exports = { isMaintenance, start };
