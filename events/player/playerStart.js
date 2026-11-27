/*
 * ASPHODEL - asphodel-muzik-micup
 * Official ASPHODEL project. All rights reserved.
 * Designed By STA
 */

const { QueueRepeatMode } = require('../../micup/constants');
const ui = require('../../structures/ui');

module.exports = async (client, queue, track) => {
    try {
        const channel = queue.metadata?.channel || queue.metadata;
        if (!channel || typeof channel.send !== 'function') return;

        const render = (q, t) => ({
            embeds: [ui.nowPlayingEmbed(q || queue, t || track, { started: true })],
            components: ui.playerButtons(q || queue)
        });

        // !play sırasında gösterilen "Hazırlanıyor" paneli varsa yeni mesaj
        // göndermek yerine onu güncelliyoruz; böylece panel anında görünüyor.
        const existing = queue.metadata?.panelMessage;
        let msg = null;
        // Panel her zaman !play komutunun kullanıldığı mesajda güncellenir.
        // Önceki oturumun buton koleksiyonu kapandığı için panelActive=false
        // kalmış olsa bile kanalda ikinci bir panel oluşturulmaz.
        if (existing && typeof existing.edit === 'function') {
            msg = await existing.edit(render(queue, track)).catch(error => {
                console.error('[playerStart edit]', error);
                return null;
            });
        }
        if (!msg && !existing) {
            // Komut mesajı hiç tutulmuyorsa (ör. kuyruk otomatik ilerledi ve
            // panel mesajı silindi) ilk paneli kanalda açarız; tekrar yok.
            msg = await channel.send(render(queue, track)).catch(error => {
                console.error('[playerStart send]', error);
                return null;
            });
        }
        if (!msg) return;
        queue.metadata.panelMessage = msg;
        queue.metadata.panelActive = true;
        queue.metadata.panelStarted = true;
        console.log('[PLAYER PANEL]', queue.guild?.id, track?.title);

        const previousCollector = queue.metadata?.panelCollector;
        const collector = msg.createMessageComponentCollector({ time: 10 * 60 * 1000 });
        if (previousCollector && previousCollector !== collector) previousCollector.stop('replaced');
        queue.metadata.panelCollector = collector;

        const inVoice = (interaction, q) => {
            const voice = interaction.member?.voice;
            const memberVoice = voice?.channelId || voice?.channel_id || null;
            const botVoiceState = interaction.guild?.members?.me?.voice;
            const botVoice = botVoiceState?.channelId || botVoiceState?.channel_id || q?.channel?.id || null;
            // Ses durumu gelmiyorsa kullanıcıyı gereksiz yere engellemeyelim.
            if (!memberVoice || !botVoice || memberVoice === botVoice) return true;
            interaction.reply({ content: '🎧 Bu kontrolleri kullanmak için benimle aynı ses kanalında olmalısın.', ephemeral: true }).catch(() => {});
            return false;
        };

        collector.on('collect', async (interaction) => {
            try {
                if (!interaction.customId?.startsWith('np_')) return;

                const q = client.player.nodes.get(interaction.guildId);
                if (!q) {
                    await interaction.reply({ content: '❌ Aktif bir oynatıcı bulunamadı.', ephemeral: true }).catch(() => {});
                    return collector.stop('no_queue');
                }
                if (!inVoice(interaction, q)) return;

                const current = q.currentTrack;
                // If track changed, let the new panel handle it
                if (!current || (track?.id && current.id && track.id !== current.id)) {
                    await interaction.reply({ content: 'ℹ️ Bu panel artık güncel değil. Yeni oynatıcı panelini kullan.', ephemeral: true }).catch(() => {});
                    return collector.stop('stale');
                }

                const ensurePlaying = async () => {
                    if (!q.isPlaying() && !q.node?.isPaused?.()) {
                        await interaction.reply({ content: '❌ Şu anda çalan bir parça yok.', ephemeral: true }).catch(() => {});
                        return false;
                    }
                    return true;
                };

                switch (interaction.customId) {
                    case 'np_pause': {
                        if (!(await ensurePlaying())) return;
                        const paused = q.node.isPaused();
                        q.node.setPaused(!paused);
                        await interaction.update(render(q, q.currentTrack)).catch(async () => {
                            await interaction.reply({ content: paused ? '▶️ Devam ettiriliyor.' : '⏸️ Duraklatıldı.', ephemeral: true }).catch(() => {});
                        });
                        break;
                    }
                    case 'np_skip': {
                        if (!(await ensurePlaying())) return;
                        const canSkip = q.tracks.size > 0 || q.repeatMode !== QueueRepeatMode.OFF;
                        if (!canSkip) {
                            await interaction.reply({ content: '⚠️ Kuyrukta geçilecek başka parça yok.', ephemeral: true }).catch(() => {});
                            return;
                        }
                        await msg.edit({ components: [] }).catch(() => {});
                        await interaction.reply({ embeds: [ui.statusEmbed({ type: 'info', title: 'Parça atlandı', description: `⏭️ **${ui.trackTitle(current)}** atlandı.` })], ephemeral: true }).catch(() => {});
                        q.node.skip();
                        collector.stop('skipped');
                        break;
                    }
                    case 'np_stop': {
                        await msg.edit({ components: [] }).catch(() => {});
                        await interaction.reply({ embeds: [ui.statusEmbed({ type: 'warning', title: 'Oynatma durduruldu', description: '⏹️ Kuyruk temizlendi ve oynatma sonlandırıldı.' })], ephemeral: true }).catch(() => {});
                        q.delete();
                        collector.stop('stopped');
                        break;
                    }
                    case 'np_prev': {
                        if (!q.history || q.history.tracks.size === 0) {
                            await interaction.reply({ content: '⚠️ Önceki parça bulunamadı.', ephemeral: true }).catch(() => {});
                            return;
                        }
                        await msg.edit({ components: [] }).catch(() => {});
                        await interaction.reply({ embeds: [ui.statusEmbed({ type: 'info', title: 'Önceki parça', description: '⏮️ Önceki parçaya dönülüyor…' })], ephemeral: true }).catch(() => {});
                        await q.history.previous().catch(() => {});
                        collector.stop('previous');
                        break;
                    }
                    case 'np_loop': {
                        const modes = [QueueRepeatMode.OFF, QueueRepeatMode.TRACK, QueueRepeatMode.QUEUE, QueueRepeatMode.AUTOPLAY];
                        const cur = q.repeatMode ?? QueueRepeatMode.OFF;
                        const idx = Math.max(0, modes.indexOf(cur));
                        const next = modes[(idx + 1) % modes.length];
                        q.setRepeatMode(next);
                        await interaction.update(render(q, q.currentTrack)).catch(() => {});
                        break;
                    }
                    case 'np_shuffle': {
                        if ((q.tracks?.size || 0) < 2) {
                            await interaction.reply({ content: '⚠️ Karıştırmak için kuyrukta en az 2 parça olmalı.', ephemeral: true }).catch(() => {});
                            return;
                        }
                        try {
                            if (typeof q.tracks.shuffle === 'function') q.tracks.shuffle();
                        } catch {}
                        await interaction.update(render(q, q.currentTrack)).catch(() => {});
                        await interaction.followUp?.({ content: '🔀 Kuyruk karıştırıldı.', ephemeral: true }).catch(() => {});
                        break;
                    }
                    case 'np_volup':
                    case 'np_voldown': {
                        const delta = interaction.customId === 'np_volup' ? 10 : -10;
                        const nextVol = Math.max(0, Math.min(150, (q.node.volume || 100) + delta));
                        q.node.setVolume(nextVol);
                        await interaction.update(render(q, q.currentTrack)).catch(() => {});
                        break;
                    }
                    case 'np_queue': {
                        const summary = ui.queueSummary(q, 10);
                        const embed = ui.statusEmbed({
                            type: 'music',
                            title: 'Sıradaki Parçalar',
                            description: summary
                        }).addFields({
                            name: 'Durum',
                            value: `Döngü: \`${ui.loopModeLabel(q.repeatMode)}\` • Bekleyen: \`${q.tracks.size}\``,
                            inline: false
                        });
                        await interaction.reply({ embeds: [embed], ephemeral: true }).catch(() => {});
                        break;
                    }
                    case 'np_refresh': {
                        await interaction.update(render(q, q.currentTrack)).catch(() => {});
                        break;
                    }
                    default:
                        break;
                }
            } catch (e) {
                console.error('[playerStart button]', e);
                try {
                    if (!interaction.replied && !interaction.deferred) {
                        await interaction.reply({ content: '❌ İşlem sırasında bir hata oluştu.', ephemeral: true });
                    }
                } catch {}
            }
        });

        collector.on('end', () => {
            // Yeni bir parça için yeni collector açıldıysa eskisinin bitişi
            // panelin butonlarını silmesin.
            if (queue.metadata?.panelCollector !== collector) return;
            queue.metadata.panelActive = false;
            msg.edit({ components: [] }).catch(() => {});
        });
    } catch (e) {
        console.error('[playerStart]', e);
    }
};
