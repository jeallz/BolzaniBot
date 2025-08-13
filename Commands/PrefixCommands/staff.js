const { EmbedBuilder, ActionRowBuilder, StringSelectMenuBuilder, StringSelectMenuOptionBuilder } = require('discord.js');
const fs = require('fs');
const path = require('path');
const colors = require('../../Util/colors.js');
const emojis = require('../../Util/emojis.js');

module.exports = {
  name: 'staff',
  description: 'Configura o sistema de staff',
  async execute(message, args) {
    // Verificar permissões do usuário
    if (!message.member.permissions.has('Administrator')) {
      return message.reply('Você não tem permissão para usar este comando.');
    }

    // Verificar se todos os argumentos foram fornecidos
    if (args.length < 3) {
      return message.reply('Uso correto: `.staff ID_CANAL ID_LOGS ID_CARGO`');
    }

    const channelId = args[0];
    const logsChannelId = args[1];
    const roleId = args[2];

    // Verificar se os canais e o cargo existem
    const channel = message.guild.channels.cache.get(channelId);
    const logsChannel = message.guild.channels.cache.get(logsChannelId);
    const role = message.guild.roles.cache.get(roleId);

    if (!channel) {
      return message.reply('O canal especificado não existe.');
    }

    if (!logsChannel) {
      return message.reply('O canal de logs especificado não existe.');
    }

    if (!role) {
      return message.reply('O cargo especificado não existe.');
    }

    // Salvar configurações no arquivo staff.json
    const dataPath = path.join(__dirname, '../../DataServer/staff.json');
    const staffConfig = {
      channelId: channelId,
      logsChannelId: logsChannelId,
      roleId: roleId
    };

    fs.writeFileSync(dataPath, JSON.stringify(staffConfig, null, 2));

    // Criar e enviar o menu dropdown no canal especificado
    const selectMenu = new StringSelectMenuBuilder()
      .setCustomId('staff_options')
      .setPlaceholder('Selecione uma opção')
      .addOptions([
        new StringSelectMenuOptionBuilder()
          .setLabel('RPP')
          .setDescription('Solicitar RPP')
          .setEmoji("<a:x_1mid:1392597957731418212>")
          .setValue('rpp'),
        new StringSelectMenuOptionBuilder()
          .setLabel('Sair da Equipe')
          .setDescription('Solicitar saída da equipe')
          .setEmoji("<a:x_2mid:1392597959220400218>")
          .setValue('sair'),
        new StringSelectMenuOptionBuilder()
          .setLabel('Trocar de Área')
          .setDescription('Solicitar troca de área')
          .setValue('trocar')
          .setEmoji("<a:x_3__mid:1392598382673002497>")
      ]);

    const row = new ActionRowBuilder().addComponents(selectMenu);

    const embed = new EmbedBuilder()
      .setTitle(`${emojis.maleta} Sistema de Staff`)
      .setDescription('Selecione uma das opções abaixo para abrir um ticket:')
      .addFields(
        { name: 'RPP', value: 'Solicitar RPP', inline: true },
        { name: 'Sair da Equipe', value: 'Solicitar saída da equipe', inline: true },
        { name: 'Trocar de Área', value: 'Solicitar troca de área', inline: true }
      )
      .setImage("https://media.discordapp.net/attachments/1400983364747399309/1404989378916257822/c681043872d770ba852178b9398f665e.webp?ex=689d31d3&is=689be053&hm=f74bf700109c55b9facbc36f23c8f9c167b9f161f55f660435a1e3c631aa14b1&=&format=webp&width=686&height=386")
      .setColor(colors.primary)
      .setTimestamp()
      .setFooter({ text: "Developed By: Jeallz | © MOSH", iconURL: "https://media.discordapp.net/attachments/1400983364747399309/1404989379197534228/a_593a0fa68a80e0f716be56e4ba628f57.gif?ex=689d31d3&is=689be053&hm=6d6878bf18aeb67788149ff97c95da6381e920f2f8743f2692cf93ae286c029d&=&width=214&height=214" });

    await channel.send({ embeds: [embed], components: [row] });

    return message.reply(`Sistema de staff configurado com sucesso no canal <#${channelId}>!`);
  }
};