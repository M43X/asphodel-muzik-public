/*
 * ASPHODEL - asphodel-muzik-micup
 * Official ASPHODEL project. All rights reserved.
 * Designed By STA
 */

const { PermissionsBitField, EmbedBuilder } = require("discord.js");

module.exports = async (client, message) => {
    if(message.author.bot || message.channel.type === "dm") return;

    const PREFIX = client.prefix;

    const mention = new RegExp(`^<@!?${client.user.id}>( |)$`);
    if (message.content.match(mention)) {
      const embed = new EmbedBuilder()
        .setColor(0x5865F2)
        .setAuthor({ name: 'ASPHODEL Müzik', iconURL: client.user.displayAvatarURL() })
        .setDescription(`Merhaba! Prefixim: \`${PREFIX}\`\n\nKomut listesi için \`${PREFIX}help\`, müzik başlatmak için \`${PREFIX}play <şarkı adı veya URL>\` yazabilirsin.`);
      return message.channel.send({ embeds: [embed] }).catch(() => {});
    };
    const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const prefixRegex = new RegExp(`^(<@!?${client.user.id}>|${escapeRegex(PREFIX)})\\s*`);
    if (!prefixRegex.test(message.content)) return;
    const [ matchedPrefix ] = message.content.match(prefixRegex);
    const args = message.content.slice(matchedPrefix.length).trim().split(/ +/g);
    const cmd = args.shift().toLowerCase();
    const command = client.commands.get(cmd) || client.commands.get(client.aliases.get(cmd));
    if(!command) return;

    if(!message.guild.members.me.permissions.has(PermissionsBitField.Flags.SendMessages)) return await message.author.send({ content: `I don't have perm  **\`SEND_MESSAGES\`** permission in <#${message.channelId}> to execute command!` }).catch(() => {});
    if(!message.guild.members.me.permissions.has(PermissionsBitField.Flags.EmbedLinks)) return await message.channel.send({ content: `I don't have perm **\`EMBED_LINKS\`** to execute command!` }).catch(() => {});

    console.log(`[KOMUT] ${command.config.name}, ${message.author.tag} Tarafından kullanıldı.`);

    try {
        await command.run(client, message, args);
    } catch (error) {
        console.log(error);
        const embed = new EmbedBuilder()
            .setColor(0xED4245)
            .setTitle('❌ Komut hatası')
            .setDescription(`Komut çalıştırılırken bir hata oluştu.\n\n\`${String(error?.errorCode || error?.message || error).slice(0, 300)}\``);

        return message.channel.send({ embeds: [embed] }).catch(() => {});
    }
}