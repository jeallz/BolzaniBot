const fs = require('fs');
const path = require('path');
const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, PermissionsBitField } = require('discord.js');
const colors = require('../../Util/colors.js');
const emojis = require('../../Util/emojis.js');

module.exports = {
  name: "recrutar",
  description: "Recruta um usuário para a equipe. Uso: .recrutar @usuário ou ID",
  async execute(message, args) {
    // Verificar permissões (ADM ou cargo de recrutador)
    const dataPath = path.join(__dirname, '../../DataServer/recrutamento.json');
    if (!fs.existsSync(dataPath)) {
      return message.reply("O sistema de recrutamento não está configurado. Use o comando `.recrutamento` primeiro.");
    }
    
    const config = JSON.parse(fs.readFileSync(dataPath, 'utf8'));
    const recrutadorRole = config.idRecrutador;
    
    if (!message.member.permissions.has(PermissionsBitField.Flags.Administrator) && 
        !message.member.roles.cache.has(recrutadorRole)) {
      return message.reply("Você não tem permissão para usar este comando. Apenas administradores ou recrutadores podem usá-lo.");
    }
    
    // Verificar se foi fornecido um usuário
    if (args.length < 1) {
      return message.reply("Uso correto: `.recrutar @usuário` ou `.recrutar ID`");
    }
    
    // Obter o ID do usuário (seja por menção ou ID direto)
    let userId = args[0];
    if (userId.startsWith('<@') && userId.endsWith('>')) {
      userId = userId.slice(2, -1);
      if (userId.startsWith('!')) {
        userId = userId.slice(1);
      }
    }
    
    // Verificar se o usuário existe no servidor
    try {
      const membro = await message.guild.members.fetch(userId);
      
      // Criar um ID único para esta interação
      const interactionId = `recrutar_${userId}_${Date.now()}`;
      
      // Criar embed para seleção de cargos
      const embed = new EmbedBuilder()
        .setTitle(`${emojis.maleta} Recrutamento de Membro`)
        .setDescription(`Você está recrutando **${membro.user.username}** para a equipe.\n\nSelecione os cargos que deseja atribuir a este membro usando o botão abaixo.`)
        .setColor(colors.primary)
        .setTimestamp()
        .setThumbnail(membro.user.displayAvatarURL({ dynamic: true }))
        .setFooter({ text: "Developed By: Jeallz | © REACE", iconURL: "https://media.discordapp.net/attachments/1400983364747399309/1400985113738874900/GIF-reace.gif?ex=688ea090&is=688d4f10&hm=de78a7c276f372a608c87aa90c3c108d8d798c9220d82e667b7dbd1cd2f47549&=&width=201&height=201" });
      
      // Criar botão para selecionar cargos
      const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId(`selecionar_cargos_${interactionId}`)
          .setLabel('Selecionar Cargos')
          .setEmoji(`${emojis.maleta}`)
          .setStyle(ButtonStyle.Secondary)
      );
      
      // Enviar mensagem com embed e botão
      await message.reply({ embeds: [embed], components: [row] });
      
    } catch (error) {
      console.error('Erro ao recrutar usuário:', error);
      message.reply("Não foi possível encontrar o usuário especificado. Verifique se o ID ou a menção está correta.");
    }
  }
};