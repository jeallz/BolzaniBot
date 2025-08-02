const fs = require('fs');
const path = require('path');
const { EmbedBuilder, PermissionsBitField } = require('discord.js');

module.exports = {
  name: "blacklist",
  description: "Sistema de blacklist. Uso: .blacklist config ID_CANAL ID_CARGO | .blacklist add ID_USUARIO | .blacklist remove ID_USUARIO | .blacklist",
  async execute(message, args) {
    const isADM = message.member.permissions.has(PermissionsBitField.Flags.Administrator);

    // .blacklist config ID_CANAL ID_CARGO
    if (args[0] === "config") {
      if (!isADM) return message.reply("Apenas administradores podem usar este comando.");
      if (args.length < 3) {
        return message.reply("Uso correto: `.blacklist config ID_CANAL ID_CARGO`");
      }
      const [ , idCanal, idCargo ] = args;
      const infosPath = path.join(__dirname, '../../DataServer/blacklistinfos.json');
      const blacklistPath = path.join(__dirname, '../../DataServer/blacklist.json');

      fs.writeFileSync(infosPath, JSON.stringify({ idCanal, idCargo }, null, 2));
      if (!fs.existsSync(blacklistPath)) fs.writeFileSync(blacklistPath, '[]');
      const blacklist = JSON.parse(fs.readFileSync(blacklistPath, 'utf8'));

      const embed = new EmbedBuilder()
        .setTitle('Blacklist do Servidor')
        .setDescription(blacklist.length > 0 ? blacklist.map(id => `<@${id}> (\`${id}\`)`).join('\n') : 'Nenhum usuário na blacklist.')
        .setColor(0xff0000);

      try {
        const canal = await message.guild.channels.fetch(idCanal);
        await canal.send({ embeds: [embed] });
        message.reply("Configuração salva e embed enviada com sucesso!");
      } catch (err) {
        message.reply("Erro ao enviar a embed no canal informado. Verifique o ID do canal.");
      }
      return;
    }

    // .blacklist add ID_USUARIO
    if (args[0] === "add") {
      const infosPath = path.join(__dirname, '../../DataServer/blacklistinfos.json');
      if (!fs.existsSync(infosPath)) return message.reply("O sistema de blacklist não está configurado.");
      const { idCanal, idCargo } = JSON.parse(fs.readFileSync(infosPath, 'utf8'));

      if (
        !message.member.roles.cache.has(idCargo) &&
        !isADM
      ) {
        return message.reply("Você não tem permissão para usar este comando.");
      }

      if (args.length < 2) {
        return message.reply("Uso correto: `.blacklist add ID_USUÁRIO`");
      }

      const userId = args[1];
      const blacklistPath = path.join(__dirname, '../../DataServer/blacklist.json');
      let blacklist = [];
      if (fs.existsSync(blacklistPath)) {
        blacklist = JSON.parse(fs.readFileSync(blacklistPath, 'utf8'));
      }
      if (blacklist.includes(userId)) {
        return message.reply("Usuário já está na blacklist.");
      }
      blacklist.push(userId);
      fs.writeFileSync(blacklistPath, JSON.stringify(blacklist, null, 2));

      // Atualiza embed no canal
      try {
        const canal = await message.guild.channels.fetch(idCanal);
        const messages = await canal.messages.fetch({ limit: 10 });
        const botMsg = messages.find(msg => msg.author.id === message.client.user.id && msg.embeds.length && msg.embeds[0].title === 'Blacklist do Servidor');
        const embed = new EmbedBuilder()
          .setTitle('Blacklist do Servidor')
          .setDescription(blacklist.map(id => `<@${id}> (\`${id}\`)`).join('\n'))
          .setColor(0xff0000);

        if (botMsg) {
          await botMsg.edit({ embeds: [embed] });
        } else {
          await canal.send({ embeds: [embed] });
        }
        message.reply("Usuário adicionado à blacklist e embed atualizada!");
      } catch (err) {
        message.reply("Erro ao atualizar a embed no canal configurado.");
      }
      return;
    }

    // .blacklist remove ID_USUARIO
    if (args[0] === "remove") {
      const infosPath = path.join(__dirname, '../../DataServer/blacklistinfos.json');
      if (!fs.existsSync(infosPath)) return message.reply("O sistema de blacklist não está configurado.");
      const { idCanal, idCargo } = JSON.parse(fs.readFileSync(infosPath, 'utf8'));

      if (
        !message.member.roles.cache.has(idCargo) &&
        !isADM
      ) {
        return message.reply("Você não tem permissão para usar este comando.");
      }

      if (args.length < 2) {
        return message.reply("Uso correto: `.blacklist remove ID_USUÁRIO`");
      }

      const userId = args[1];
      const blacklistPath = path.join(__dirname, '../../DataServer/blacklist.json');
      let blacklist = [];
      if (fs.existsSync(blacklistPath)) {
        blacklist = JSON.parse(fs.readFileSync(blacklistPath, 'utf8'));
      }
      if (!blacklist.includes(userId)) {
        return message.reply("Usuário não está na blacklist.");
      }
      blacklist = blacklist.filter(id => id !== userId);
      fs.writeFileSync(blacklistPath, JSON.stringify(blacklist, null, 2));

      // Atualiza embed no canal
      try {
        const canal = await message.guild.channels.fetch(idCanal);
        const messages = await canal.messages.fetch({ limit: 10 });
        const botMsg = messages.find(msg => msg.author.id === message.client.user.id && msg.embeds.length && msg.embeds[0].title === 'Blacklist do Servidor');
        const embed = new EmbedBuilder()
          .setTitle('Blacklist do Servidor')
          .setDescription(blacklist.length > 0 ? blacklist.map(id => `<@${id}> (\`${id}\`)`).join('\n') : 'Nenhum usuário na blacklist.')
          .setColor(0xff0000);

        if (botMsg) {
          await botMsg.edit({ embeds: [embed] });
        } else {
          await canal.send({ embeds: [embed] });
        }
        message.reply("Usuário removido da blacklist e embed atualizada!");
      } catch (err) {
        message.reply("Erro ao atualizar a embed no canal configurado.");
      }
      return;
    }

    // .blacklist
    if (args.length === 0) {
      if (!isADM) return message.reply("Apenas administradores podem usar este comando.");
      const blacklistPath = path.join(__dirname, '../../DataServer/blacklist.json');
      if (!fs.existsSync(blacklistPath)) return message.reply("Nenhum usuário na blacklist.");
      const blacklist = JSON.parse(fs.readFileSync(blacklistPath, 'utf8'));
      if (!blacklist.length) return message.reply("Nenhum usuário na blacklist.");

      const embed = new EmbedBuilder()
        .setTitle('Blacklist do Servidor')
        .setDescription(blacklist.map(id => `<@${id}> (\`${id}\`)`).join('\n'))
        .setColor(0xff0000);

      return message.reply({ embeds: [embed] });
    }
  }
};