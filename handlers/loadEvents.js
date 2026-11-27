/*
 * ASPHODEL - asphodel-muzik-micup
 * Official ASPHODEL project. All rights reserved.
 * Designed By STA
 */

const { readdirSync } = require("fs")
const path = require('path');
const delay = require('delay');
const chalk = require("chalk");

module.exports = async (client, message) => {
    const load = dirs => {
        const events = readdirSync(path.join(__dirname, '..', 'events', dirs)).filter(d => d.endsWith('.js'));
        for (let file of events) {
            const evt = require(`../events/${dirs}/${file}`);
            let eName = file.split('.')[0];
            client.on(eName, evt.bind(null, client));
          };
        };
      ["client", "guild"].forEach(x => load(x));
      await delay(4000);
      console.log(chalk.greenBright(`[BİLGİ] Global Events Başarıyla Yüklendi!`));
};