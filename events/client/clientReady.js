/*
 * ASPHODEL - asphodel-muzik-micup
 * Official ASPHODEL project. All rights reserved.
 * Designed By STA
 */

const figlet = require('figlet');
const chalk = require('chalk');
const { isMaintenance } = require('../../maintenance');
module.exports = async (client) => {
  figlet(client.user.tag, function(err, data) {
    if (err) {
        console.log('hata var kontrol edin (ready)');
        console.dir(err);
        return;
    }
    console.log(chalk.red.bold(data));
  });

  let guilds = client.guilds.cache.size;
  let users = client.users.cache.size;
  let channels = client.channels.cache.size;

  const activities = [
      `${client.prefix}help • ASPHODEL Müzik`,
      `${client.prefix}play <şarkı>`,
      `Müzik • ${client.prefix}help`
  ];

  const setPresence = () => {
      if (isMaintenance()) return; // bakim activity'sini 30 sn'lik dondurme ezmesin
      try {
          const text = activities[Math.floor(Math.random() * activities.length)];
          client.user.setPresence({ activities: [{ name: text, type: 2 }], status: 'online' });
      } catch {}
  };

  setPresence();
  setInterval(setPresence, 30000);
}