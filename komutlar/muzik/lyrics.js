/*
 * ASPHODEL - asphodel-muzik-micup
 * Official ASPHODEL project. All rights reserved.
 * Designed By STA
 */

const lyricsfinder = require('lyrics-finder');
const ui = require('../../structures/ui');

module.exports = {
    config: {
        name: 'lyrics',
        aliases: ['sözler', 'sozler', 'lyric'],
        description: 'Çalan veya belirtilen parçanın sözlerini gösterir.',
        kategori: 'muzik'
    },
    run: async (client, message, args) => {
        const msg = await message.channel.send({ embeds: [ui.statusEmbed({ type: 'info', title: 'Sözler aranıyor', description: 'Parça sözleri getiriliyor…' })] }).catch(() => null);
        const queue = client.player.nodes.get(message.guild.id);
        const currentSong = queue?.currentTrack?.title || queue?.currentTrack?.cleanTitle;
        let song = args.join(' ').trim();
        if (!song && currentSong) song = currentSong;

        if (!song) {
            return msg?.edit({ content: ' ', embeds: [ui.statusEmbed({ type: 'warning', title: 'Parça belirtilmedi', description: 'Şu anda çalan bir parça yok. Bir şarkı adı yazarak aratabilirsin.\n\nÖrnek: `!lyrics Believer`' })] }).catch(() => {});
        }

        try {
            const lyrics = await lyricsfinder(song, '');
            if (!lyrics) {
                return msg?.edit({ content: ' ', embeds: [ui.statusEmbed({ type: 'warning', title: 'Söz bulunamadı', description: `**${ui.truncate(song, 100)}** için söz bulunamadı.` })] }).catch(() => {});
            }

            const max = 3900;
            const chunks = [];
            let text = String(lyrics);
            while (text.length > max) {
                let cut = text.lastIndexOf('\n', max);
                if (cut < 1500) cut = max;
                chunks.push(text.slice(0, cut));
                text = text.slice(cut).trimStart();
            }
            if (text) chunks.push(text);

            const embed = ui.baseEmbed(ui.BRAND.color)
                .setAuthor({ name: '📝 Şarkı Sözleri', iconURL: client.user.displayAvatarURL() })
                .setTitle(ui.truncate(song, 256))
                .setDescription(chunks[0] || '—');
            ui.footer(embed, chunks.length > 1 ? `1/${chunks.length} • ${ui.BRAND.name}` : ui.BRAND.name);

            await msg?.edit({ content: ' ', embeds: [embed] }).catch(() => {});

            // send remaining chunks if any (rare but nicer UX)
            for (let i = 1; i < Math.min(chunks.length, 3); i++) {
                const e = ui.baseEmbed(ui.BRAND.color)
                    .setTitle(`${ui.truncate(song, 200)} (devam ${i + 1}/${chunks.length})`)
                    .setDescription(chunks[i]);
                ui.footer(e, `${i + 1}/${chunks.length}`);
                await message.channel.send({ embeds: [e] }).catch(() => {});
            }
            if (chunks.length > 3) {
                await message.channel.send({ embeds: [ui.statusEmbed({ type: 'info', title: 'Sözler çok uzun', description: 'Sözlerin geri kalanı çok uzun olduğu için kısaltıldı.' })] }).catch(() => {});
            }
            return;
        } catch (err) {
            console.log('[LYRICS]', err);
            return msg?.edit({ content: ' ', embeds: [ui.statusEmbed({ type: 'error', title: 'Sözler alınamadı', description: 'Sözler getirilirken bir hata oluştu.' })] }).catch(() => {});
        }
    }
};
