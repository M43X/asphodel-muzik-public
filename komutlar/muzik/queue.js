/*
 * ASPHODEL - asphodel-muzik-micup
 * Official ASPHODEL project. All rights reserved.
 * Designed By STA
 */

const ui = require('../../structures/ui');
const pagequeue = require('../../structures/pagequeue.js');

module.exports = {
    config: {
        name: 'queue',
        aliases: ['q', 'que'],
        description: 'Müzik kuyruğunu gösterir.',
        kategori: 'muzik'
    },
    run: async (client, message, args) => {
        const queue = client.player.nodes.get(message.guild.id);
        if (!queue || !queue.currentTrack) {
            return message.channel.send({ embeds: [ui.statusEmbed({ type: 'warning', title: 'Kuyruk boş', description: 'Şu anda çalan veya bekleyen bir parça yok.' })] }).catch(() => {});
        }

        const { channel } = message.member.voice || {};
        if (!channel || channel.id !== message.guild.members.me.voice.channelId) {
            return message.channel.send({ embeds: [ui.statusEmbed({ type: 'warning', title: 'Aynı kanalda olmalısın', description: 'Kuyruğu görmek için benimle aynı ses kanalında olmalısın.' })] }).catch(() => {});
        }

        const tracks = queue.tracks.toArray ? queue.tracks.toArray() : [];
        const current = queue.currentTrack;
        const perPage = 10;
        const pagesNum = Math.max(1, Math.ceil(tracks.length / perPage));

        const header = [
            `**Şu an çalan:** [${ui.trackTitle(current)}](${current?.url || '#'})`,
            `\`${ui.progressOf(queue)}\``,
            `**İsteyen:** ${ui.requesterOf(current, queue)} • **Döngü:** \`${ui.loopModeLabel(queue.repeatMode)}\` • **Ses:** \`${queue.node?.volume ?? 100}%\``
        ].join('\n');

        const makePage = (pageIndex) => {
            const slice = tracks.slice(pageIndex * perPage, pageIndex * perPage + perPage);
            const lines = slice.length
                ? slice.map((song, idx) => {
                    const n = pageIndex * perPage + idx + 1;
                    return `**${n}.** [${ui.trackTitle(song)}](${song?.url || '#'}) • \`${song?.duration || '?:??'}\` • ${ui.requesterOf(song, queue)}`;
                }).join('\n')
                : '_Kuyrukta bekleyen başka parça yok._';

            const embed = ui.baseEmbed(ui.BRAND.color)
                .setAuthor({ name: `📜 Kuyruk • ${message.guild.name}`, iconURL: message.guild.iconURL({ dynamic: true }) || undefined })
                .setDescription(`${header}\n\n**Sıradakiler**\n${lines}`)
                .setThumbnail(current?.thumbnail || null);
            return embed;
        };

        const pages = [];
        for (let i = 0; i < pagesNum; i++) pages.push(makePage(i));

        const totalDuration = ui.safe(() => queue.durationFormatted, '') || ui.safe(() => queue.node?.totalDuration, '') || '';
        const totalCount = tracks.length + 1;

        if (!args[0]) {
            if (pages.length > 1) return pagequeue(client, message, pages, 120000, totalCount, totalDuration || '');
            return message.channel.send({ embeds: [ui.footer(pages[0], `${totalCount} parça${totalDuration ? ` • ${totalDuration}` : ''}`)] }).catch(() => {});
        }

        if (isNaN(args[0])) {
            return message.channel.send({ embeds: [ui.statusEmbed({ type: 'warning', title: 'Geçersiz giriş', description: 'Lütfen bir sayfa numarası belirtin.' })] }).catch(() => {});
        }
        const pageNum = Number(args[0]) <= 0 ? 0 : Number(args[0]) - 1;
        if (pageNum >= pagesNum) {
            return message.channel.send({ embeds: [ui.statusEmbed({ type: 'warning', title: 'Sayfa bulunamadı', description: `Yalnızca **${pagesNum}** sayfa mevcut.` })] }).catch(() => {});
        }
        return message.channel.send({ embeds: [ui.footer(pages[pageNum], `${totalCount} parça${totalDuration ? ` • ${totalDuration}` : ''}`)] }).catch(() => {});
    }
};
