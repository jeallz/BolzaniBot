const fs = require('fs');
const path = require('path');
const { 
  EmbedBuilder, 
  ActionRowBuilder, 
  ButtonBuilder, 
  ButtonStyle, 
  ChannelType,
  AttachmentBuilder
} = require('discord.js');
const colors = require('../Util/colors.js');
const emojis = require('../Util/emojis.js');

module.exports = {
  name: 'interactionCreate',
  async execute(interaction, client) {
    // Verificar se é uma interação de menu dropdown
    if (interaction.isStringSelectMenu() && interaction.customId === 'staff_options') {
      const selectedOption = interaction.values[0];
      
      // Carregar configurações do staff
      const dataPath = path.join(__dirname, '../DataServer/staff.json');
      if (!fs.existsSync(dataPath)) {
        return interaction.reply({ content: 'O sistema de staff não está configurado.', flags: 64 });
      }
      
      const config = JSON.parse(fs.readFileSync(dataPath, 'utf8'));
      const logsChannel = interaction.guild.channels.cache.get(config.logsChannelId);
      
      if (!logsChannel) {
        return interaction.reply({ content: 'O canal de logs não foi encontrado.', flags: 64 });
      }
      
      // Determinar o tipo de ticket
      let ticketType = '';
      switch (selectedOption) {
        case 'rpp':
          ticketType = 'RPP';
          break;
        case 'sair':
          ticketType = 'Sair da Equipe';
          break;
        case 'trocar':
          ticketType = 'Trocar de Área';
          break;
        default:
          return interaction.reply({ content: 'Opção inválida.', flags: 64 });
      }
      
      // Criar nome do canal
      const ticketName = `${selectedOption.toLowerCase()}-${interaction.user.username.toLowerCase()}`;
      
      // Criar canal na mesma categoria do canal de logs
      const category = logsChannel.parent;
      
      try {
        const ticketChannel = await interaction.guild.channels.create({
          name: ticketName,
          type: ChannelType.GuildText,
          parent: category ? category.id : null,
          permissionOverwrites: [
            {
              id: interaction.guild.id,
              deny: ['ViewChannel']
            },
            {
              id: interaction.user.id,
              allow: ['ViewChannel', 'SendMessages', 'ReadMessageHistory']
            },
            {
              id: config.roleId,
              allow: ['ViewChannel', 'SendMessages', 'ReadMessageHistory']
            },
            {
              id: client.user.id,
              allow: ['ViewChannel', 'SendMessages', 'ReadMessageHistory', 'ManageChannels']
            }
          ]
        });
        
        // Criar botões para o ticket
        const buttons = new ActionRowBuilder()
          .addComponents(
            new ButtonBuilder()
              .setCustomId(`close_ticket_${ticketChannel.id}`)
              .setLabel('Fechar')
              .setStyle(ButtonStyle.Danger)
              .setEmoji('🔒'),
            new ButtonBuilder()
              .setCustomId(`create_call_${ticketChannel.id}`)
              .setLabel('Criar Call')
              .setStyle(ButtonStyle.Success)
              .setEmoji('🔊'),
            new ButtonBuilder()
              .setCustomId(`delete_call_${ticketChannel.id}`)
              .setLabel('Deletar Call')
              .setStyle(ButtonStyle.Secondary)
              .setEmoji('🗑️'),
            new ButtonBuilder()
              .setCustomId(`notify_user_${interaction.user.id}_${ticketChannel.id}`)
              .setLabel('Notificar')
              .setStyle(ButtonStyle.Primary)
              .setEmoji('🔔')
          );
        
        // Criar embed para o ticket
        const ticketEmbed = new EmbedBuilder()
          .setTitle(`${emojis.maleta} Ticket: ${ticketType}`)
          .setDescription(`Por favor, aguarde um membro da equipe atender seu ticket.`)
          .setColor(colors.primary)
          .setTimestamp()
          .setFooter({ text: "Developed By: Jeallz | © MOSH", iconURL: "https://media.discordapp.net/attachments/1400983364747399309/1404989379197534228/a_593a0fa68a80e0f716be56e4ba628f57.gif?ex=689d31d3&is=689be053&hm=6d6878bf18aeb67788149ff97c95da6381e920f2f8743f2692cf93ae286c029d&=&width=214&height=214" });
        
        // Enviar embed com botões no canal do ticket
        await ticketChannel.send({ embeds: [ticketEmbed], components: [buttons], content: `<@${interaction.user.id}> <@&${config.roleId}>\n\n` });
        
        // Criar embed para o canal de logs
        const logEmbed = new EmbedBuilder()
          .setTitle(`${emojis.maleta} Novo Ticket Criado`)
          .setDescription(`**Tipo:** ${ticketType}\n**Canal:** <#${ticketChannel.id}>\n**Criado por:** <@${interaction.user.id}> (${interaction.user.tag})\n**ID do Usuário:** ${interaction.user.id}\n**Conta criada em:** <t:${Math.floor(interaction.user.createdTimestamp / 1000)}:F>\n**Entrou no servidor em:** <t:${Math.floor(interaction.member.joinedTimestamp / 1000)}:F>`)
          .setColor(colors.primary)
          .setTimestamp()
          .setThumbnail(interaction.user.displayAvatarURL({ dynamic: true }))
          .setFooter({ text: "Developed By: Jeallz | © MOSH", iconURL: "https://media.discordapp.net/attachments/1400983364747399309/1404989379197534228/a_593a0fa68a80e0f716be56e4ba628f57.gif?ex=689d31d3&is=689be053&hm=6d6878bf18aeb67788149ff97c95da6381e920f2f8743f2692cf93ae286c029d&=&width=214&height=214" });
        
        // Enviar embed no canal de logs
        await logsChannel.send({ embeds: [logEmbed] });
        
        // Responder ao usuário
        await interaction.reply({ content: `Ticket criado com sucesso! <#${ticketChannel.id}>`, flags: 64 });
      } catch (error) {
        console.error('Erro ao criar ticket:', error);
        await interaction.reply({ content: 'Ocorreu um erro ao criar o ticket.', flags: 64 });
      }
    }
    
    // Botão para fechar o ticket
    if (interaction.isButton() && interaction.customId.startsWith('close_ticket_')) {
      const channelId = interaction.customId.split('close_ticket_')[1];
      const channel = interaction.guild.channels.cache.get(channelId);
      
      if (!channel) {
        return interaction.reply({ content: 'Este canal não existe mais.', flags: 64 });
      }
      
      try {
        // Gerar transcript do canal
        const messages = await channel.messages.fetch({ limit: 100 });
        let transcript = '';
        
        messages.reverse().forEach(msg => {
          const timestamp = new Date(msg.createdTimestamp).toLocaleString();
          const author = msg.author.tag;
          const content = msg.content || '[Embed/Attachment]';
          transcript += `[${timestamp}] ${author}: ${content}\n`;
        });
        
        // Criar arquivo HTML com o transcript
        const html = `
        <!DOCTYPE html>
        <html>
        <head>
          <title>Transcript - ${channel.name}</title>
          <style>
            body { font-family: Arial, sans-serif; margin: 20px; }
            .message { margin-bottom: 10px; }
            .timestamp { color: #666; }
            .author { font-weight: bold; }
            .content { margin-top: 5px; }
          </style>
        </head>
        <body>
          <h1>Transcript do Canal: ${channel.name}</h1>
          <div class="transcript">
            ${transcript.split('\n').map(line => {
              if (!line) return '';
              const match = line.match(/\[(.*?)\] (.*?): (.*)/s);
              if (!match) return `<div class="message">${line}</div>`;
              const [, timestamp, author, content] = match;
              return `
                <div class="message">
                  <span class="timestamp">[${timestamp}]</span>
                  <span class="author">${author}:</span>
                  <div class="content">${content}</div>
                </div>
              `;
            }).join('')}
          </div>
        </body>
        </html>
        `;
        
        // Carregar configurações do staff
        const dataPath = path.join(__dirname, '../DataServer/staff.json');
        if (!fs.existsSync(dataPath)) {
          return interaction.reply({ content: 'O sistema de staff não está configurado.', flags: 64 });
        }
        
        const config = JSON.parse(fs.readFileSync(dataPath, 'utf8'));
        const logsChannel = interaction.guild.channels.cache.get(config.logsChannelId);
        
        if (!logsChannel) {
          return interaction.reply({ content: 'O canal de logs não foi encontrado.', flags: 64 });
        }
        
        // Criar buffer do HTML
        const buffer = Buffer.from(html, 'utf-8');
        const attachment = new AttachmentBuilder(buffer, { name: `transcript-${channel.name}.html` });
        
        // Enviar transcript para o canal de logs
        await logsChannel.send({ 
          content: `Transcript do ticket ${channel.name}:`, 
          files: [attachment] 
        });
        
        // Informar que o canal será deletado
        await interaction.reply({ content: 'Este canal será deletado em 5 segundos...', flags: 64 });
        
        // Aguardar 5 segundos e deletar o canal
        setTimeout(() => {
          channel.delete().catch(error => {
            console.error('Erro ao deletar canal:', error);
          });
        }, 5000);
      } catch (error) {
        console.error('Erro ao fechar ticket:', error);
        await interaction.reply({ content: 'Ocorreu um erro ao fechar o ticket.', flags: 64 });
      }
    }
    
    // Botão para criar call
    if (interaction.isButton() && interaction.customId.startsWith('create_call_')) {
      const channelId = interaction.customId.split('create_call_')[1];
      const textChannel = interaction.guild.channels.cache.get(channelId);
      
      if (!textChannel) {
        return interaction.reply({ content: 'Este canal não existe mais.', flags: 64 });
      }
      
      try {
        // Verificar se já existe uma call para este ticket
        const existingVoiceChannel = interaction.guild.channels.cache.find(
          channel => channel.type === ChannelType.GuildVoice && channel.name === `📞・call-${textChannel.name}`
        );
        
        if (existingVoiceChannel) {
          return interaction.reply({ content: `Já existe uma call para este ticket: <#${existingVoiceChannel.id}>`, flags: 64 });
        }
        
        // Criar canal de voz na mesma categoria
        const voiceChannel = await interaction.guild.channels.create({
          name: `📞・call-${textChannel.name}`,
          type: ChannelType.GuildVoice,
          parent: textChannel.parent ? textChannel.parent.id : null,
          permissionOverwrites: [
            {
              id: interaction.guild.id,
              deny: ['ViewChannel']
            },
            {
              id: textChannel.permissionOverwrites.cache.find(overwrite => 
                overwrite.type === 1 && overwrite.id !== client.user.id
              )?.id,
              allow: ['ViewChannel', 'Connect', 'Speak']
            },
            {
              id: client.user.id,
              allow: ['ViewChannel', 'ManageChannels']
            }
          ]
        });
        
        await interaction.reply({ content: `Call criada com sucesso! <#${voiceChannel.id}>`, flags: 64 });
      } catch (error) {
        console.error('Erro ao criar call:', error);
        await interaction.reply({ content: 'Ocorreu um erro ao criar a call.', flags: 64 });
      }
    }
    
    // Botão para deletar call
    if (interaction.isButton() && interaction.customId.startsWith('delete_call_')) {
      const channelId = interaction.customId.split('delete_call_')[1];
      const textChannel = interaction.guild.channels.cache.get(channelId);
      
      if (!textChannel) {
        return interaction.reply({ content: 'Este canal não existe mais.', flags: 64 });
      }
      
      try {
        // Encontrar a call associada a este ticket
        const voiceChannel = interaction.guild.channels.cache.find(
          channel => channel.type === ChannelType.GuildVoice && channel.name === `📞・call-${textChannel.name}`
        );
        
        if (!voiceChannel) {
          return interaction.reply({ content: 'Não existe uma call para este ticket.', flags: 64 });
        }
        
        // Deletar a call
        await voiceChannel.delete();
        await interaction.reply({ content: 'Call deletada com sucesso!', flags: 64 });
      } catch (error) {
        console.error('Erro ao deletar call:', error);
        await interaction.reply({ content: 'Ocorreu um erro ao deletar a call.', flags: 64 });
      }
    }
    
    // Botão para notificar usuário
    if (interaction.isButton() && interaction.customId.startsWith('notify_user_')) {
      const parts = interaction.customId.split('notify_user_')[1].split('_');
      const userId = parts[0];
      const channelId = parts[1];
      
      try {
        await interaction.reply({ content: `<@${userId}>, ainda está aí? \n Se não houver resposta, seu ticket será fechado.` });
      } catch (error) {
        console.error('Erro ao notificar usuário:', error);
        await interaction.reply({ content: 'Ocorreu um erro ao notificar o usuário.', flags: 64 });
      }
    }
  }
};