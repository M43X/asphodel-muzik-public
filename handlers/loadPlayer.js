/*
 * ASPHODEL - asphodel-muzik-micup
 * Official ASPHODEL project. All rights reserved.
 * Designed By STA
 */

const { readdirSync } = require("fs");
const path = require('path');
const chalk = require("chalk");
const delay = require("delay");

module.exports = async (client) => {
    try {
        const dir = path.join(__dirname, '..', 'events', 'player');
        readdirSync(dir).forEach(file => {
            if (!file.endsWith('.js')) return;
            if (file === 'error.js') return; // eski duplicate: playerError.js zaten kayitli
            const event = require(`../events/player/${file}`);
            const eventName = file.split(".")[0];
            client.player.events.on(eventName, event.bind(null, client));
        });
    } catch (e) {
        console.log(e);
    }
    await delay(4000);
    console.log(chalk.greenBright(`[BİLGİ] Player Events Başarıyla Yüklendi!`));
};
