/*
 * ASPHODEL - asphodel-muzik-micup
 * Official ASPHODEL project. All rights reserved.
 * Designed By STA
 */

const chalk = require('chalk');
const ui = require('../../structures/ui');

module.exports = {
    config: {
        name: 'restart',
        description: 'Botu kapatır (yalnızca sahip).',
        kategori: 'diger',
        aliases: ['stopbot']
    },
    run: async (client, message) => {
        if (message.author.id != client.sahip) {
            return message.channel.send({ embeds: [ui.statusEmbed({ type: 'error', title: 'Yetki yok', description: 'Bu komutu yalnızca bot sahibi kullanabilir.' })] }).catch(() => {});
        }

        await message.channel.send({ embeds: [ui.statusEmbed({ type: 'warning', title: 'Bot kapatılıyor', description: 'İşlem başlatıldı, bot kısa süre içinde kapanacak.' })] }).catch(() => {});
        console.log(chalk.red('[BOT] Sahip tarafından kapatılıyor...'));
        process.exit(0);
    }
};
