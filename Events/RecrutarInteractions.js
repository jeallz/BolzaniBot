const fs = require('fs');
const path = require('path');
const {
  StringSelectMenuBuilder, StringSelectMenuOptionBuilder, ActionRowBuilder,
  EmbedBuilder, ButtonBuilder, ButtonStyle, PermissionFlagsBits
} = require('discord.js');
const colors = require('../Util/colors.js');
const emojis = require('../Util/emojis.js');

module.exports = {
  name: 'interactionCreate',
  async execute(interaction, client) {
    // Botão para selecionar cargos
    if (interaction.isButton() && interaction.customId.startsWith('selecionar_cargos_')) {
      const interactionId = interaction.customId.split('selecionar_cargos_')[1];
      // Corrigir a extração do userId - o formato é "recrutar_userId_timestamp"
      const parts = interactionId.split('_');
      const userId = parts[1]; // O userId é a segunda parte do interactionId
      
      // Verificar permissões do recrutador
      const dataPath = path.join(__dirname, '../DataServer/recrutamento.json');
      if (!fs.existsSync(dataPath)) return;
      const config = JSON.parse(fs.readFileSync(dataPath, 'utf8'));
      
      const recrutadorRole = config.idRecrutador;
      if (!interaction.member.roles.cache.has(recrutadorRole) && 
          !interaction.member.permissions.has(PermissionFlagsBits.Administrator)) {
        return interaction.reply({ content: 'Você não tem permissão para usar este botão.', flags: 64 });
      }
      
      try {
        // Obter todos os cargos do servidor
        const roles = interaction.guild.roles.cache
          .filter(role => 
            role.name !== '@everyone' && 
            !role.managed && 
            role.position < interaction.guild.members.me.roles.highest.position
          )
          .sort((a, b) => b.position - a.position)
          .map(role => {
            return new StringSelectMenuOptionBuilder()
              .setLabel(role.name)
              .setDescription(`Cargo: ${role.name}`)
              .setValue(role.id);
          });
        
        // Criar menu de seleção de cargos (limitado a 25 opções por vez)
        const maxOptions = 25;
        const roleChunks = [];
        
        for (let i = 0; i < roles.length; i += maxOptions) {
          roleChunks.push(roles.slice(i, i + maxOptions));
        }
        
        // Criar o primeiro menu de seleção
        if (roleChunks.length > 0) {
          const selectMenu = new StringSelectMenuBuilder()
            .setCustomId(`roles_select_${interactionId}_0`)
            .setPlaceholder('Selecione os cargos para atribuir')
            .setMinValues(1)
            .setMaxValues(roleChunks[0].length)
            .addOptions(roleChunks[0]);
          
          const row = new ActionRowBuilder().addComponents(selectMenu);
          
          // Adicionar botões de navegação se houver mais de um chunk
          const navigationRow = new ActionRowBuilder();
          
          if (roleChunks.length > 1) {
            navigationRow.addComponents(
              new ButtonBuilder()
                .setCustomId(`next_roles_${interactionId}_0`)
                .setLabel('Próxima Página')
                .setStyle(ButtonStyle.Primary)
            );
          }
          
          // Adicionar botão de confirmar
          navigationRow.addComponents(
            new ButtonBuilder()
              .setCustomId(`confirm_roles_${interactionId}`)
              .setLabel('Confirmar Seleção')
              .setStyle(ButtonStyle.Success)
          );
          
          const components = [row];
          if (navigationRow.components.length > 0) {
            components.push(navigationRow);
          }
          
          await interaction.reply({
            content: 'Selecione os cargos que deseja atribuir ao membro:',
            components: components,
            flags: 64
          });
        } else {
          await interaction.reply({
            content: 'Não há cargos disponíveis para atribuir.',
            flags: 64
          });
        }
      } catch (error) {
        console.error('Erro ao criar menu de seleção de cargos:', error);
        await interaction.reply({
          content: 'Ocorreu um erro ao criar o menu de seleção de cargos.',
          flags: 64
        });
      }
    }
    
    // Navegação entre páginas de cargos
    if (interaction.isButton() && (interaction.customId.startsWith('next_roles_') || interaction.customId.startsWith('prev_roles_'))) {
      const parts = interaction.customId.split('_');
      const interactionId = parts[2];
      const currentPage = parseInt(parts[3]);
      const isNext = interaction.customId.startsWith('next_roles_');
      
      // Verificar permissões do recrutador
      const dataPath = path.join(__dirname, '../DataServer/recrutamento.json');
      if (!fs.existsSync(dataPath)) return;
      const config = JSON.parse(fs.readFileSync(dataPath, 'utf8'));
      
      const recrutadorRole = config.idRecrutador;
      if (!interaction.member.roles.cache.has(recrutadorRole) && 
          !interaction.member.permissions.has(PermissionFlagsBits.Administrator)) {
        return interaction.reply({ content: 'Você não tem permissão para usar este botão.', flags: 64 });
      }
      
      try {
        // Obter todos os cargos do servidor
        const roles = interaction.guild.roles.cache
          .filter(role => 
            role.name !== '@everyone' && 
            !role.managed && 
            role.position < interaction.guild.members.me.roles.highest.position
          )
          .sort((a, b) => b.position - a.position)
          .map(role => {
            return new StringSelectMenuOptionBuilder()
              .setLabel(role.name)
              .setDescription(`Cargo: ${role.name}`)
              .setValue(role.id);
          });
        
        // Criar menu de seleção de cargos (limitado a 25 opções por vez)
        const maxOptions = 25;
        const roleChunks = [];
        
        for (let i = 0; i < roles.length; i += maxOptions) {
          roleChunks.push(roles.slice(i, i + maxOptions));
        }
        
        // Calcular a nova página
        let newPage = isNext ? currentPage + 1 : currentPage - 1;
        if (newPage < 0) newPage = roleChunks.length - 1;
        if (newPage >= roleChunks.length) newPage = 0;
        
        // Criar o menu de seleção para a nova página
        const selectMenu = new StringSelectMenuBuilder()
          .setCustomId(`roles_select_${interactionId}_${newPage}`)
          .setPlaceholder('Selecione os cargos para atribuir')
          .setMinValues(1)
          .setMaxValues(roleChunks[newPage].length)
          .addOptions(roleChunks[newPage]);
        
        const row = new ActionRowBuilder().addComponents(selectMenu);
        
        // Adicionar botões de navegação
        const navigationRow = new ActionRowBuilder();
        
        if (roleChunks.length > 1) {
          navigationRow.addComponents(
            new ButtonBuilder()
              .setCustomId(`prev_roles_${interactionId}_${newPage}`)
              .setLabel('Página Anterior')
              .setStyle(ButtonStyle.Primary),
            new ButtonBuilder()
              .setCustomId(`next_roles_${interactionId}_${newPage}`)
              .setLabel('Próxima Página')
              .setStyle(ButtonStyle.Primary)
          );
        }
        
        // Adicionar botão de confirmar
        navigationRow.addComponents(
          new ButtonBuilder()
            .setCustomId(`confirm_roles_${interactionId}`)
            .setLabel('Confirmar Seleção')
            .setStyle(ButtonStyle.Success)
        );
        
        const components = [row];
        if (navigationRow.components.length > 0) {
          components.push(navigationRow);
        }
        
        await interaction.update({
          content: `Selecione os cargos que deseja atribuir ao membro (Página ${newPage + 1}/${roleChunks.length}):`,
          components: components
        });
      } catch (error) {
        console.error('Erro ao navegar entre páginas de cargos:', error);
        await interaction.reply({
          content: 'Ocorreu um erro ao navegar entre as páginas de cargos.',
          flags: 64
        });
      }
    }
    
    // Seleção de cargos
    if (interaction.isStringSelectMenu() && interaction.customId.startsWith('roles_select_')) {
      const parts = interaction.customId.split('_');
      const interactionId = parts[2];
      // Corrigir a extração do userId - o formato é "recrutar_userId_timestamp"
      const idParts = interactionId.split('_');
      const userId = idParts[1]; // O userId é a segunda parte do interactionId
      
      // Armazenar os cargos selecionados temporariamente
      const selectedRoles = interaction.values;
      
      // Criar um arquivo temporário para armazenar os cargos selecionados
      const tempPath = path.join(__dirname, '../DataServer/temp_roles.json');
      let tempData = {};
      
      if (fs.existsSync(tempPath)) {
        tempData = JSON.parse(fs.readFileSync(tempPath, 'utf8'));
      }
      
      // Usar apenas a primeira parte do ID (recrutar) como chave
      const storageKey = interactionId.split('_')[0];
      
      // Adicionar ou atualizar os cargos selecionados para este usuário
      if (!tempData[storageKey]) {
        tempData[storageKey] = [];
      }
      
      // Adicionar novos cargos selecionados (evitando duplicatas)
      selectedRoles.forEach(roleId => {
        if (!tempData[storageKey].includes(roleId)) {
          tempData[storageKey].push(roleId);
        }
      });
      
      fs.writeFileSync(tempPath, JSON.stringify(tempData, null, 2));
      
      await interaction.reply({
        content: `Você selecionou ${selectedRoles.length} cargo(s). Você pode selecionar mais cargos de outras páginas ou clicar em 'Confirmar Seleção' quando terminar.`,
        flags: 64
      });
    }
    
    // Confirmar seleção de cargos
    if (interaction.isButton() && interaction.customId.startsWith('confirm_roles_')) {
      const interactionId = interaction.customId.split('confirm_roles_')[1];
      // Corrigir a extração do userId - o formato é "recrutar_userId_timestamp"
      const parts = interactionId.split('_');
      const userId = parts[1]; // O userId é a segunda parte do interactionId
      
      // Verificar permissões do recrutador
      const dataPath = path.join(__dirname, '../DataServer/recrutamento.json');
      if (!fs.existsSync(dataPath)) return;
      const config = JSON.parse(fs.readFileSync(dataPath, 'utf8'));
      
      const recrutadorRole = config.idRecrutador;
      if (!interaction.member.roles.cache.has(recrutadorRole) && 
          !interaction.member.permissions.has(PermissionFlagsBits.Administrator)) {
        return interaction.reply({ content: 'Você não tem permissão para usar este botão.', flags: 64 });
      }
      
      try {
        // Obter os cargos selecionados do arquivo temporário
        const tempPath = path.join(__dirname, '../DataServer/temp_roles.json');
        if (!fs.existsSync(tempPath)) {
          return interaction.reply({
            content: 'Nenhum cargo foi selecionado. Por favor, selecione pelo menos um cargo.',
            flags: 64
          });
        }
        
        const tempData = JSON.parse(fs.readFileSync(tempPath, 'utf8'));
        // Usar apenas a primeira parte do ID (recrutar) como chave
        const storageKey = interactionId.split('_')[0];
        const selectedRoles = tempData[storageKey] || [];
        
        if (selectedRoles.length === 0) {
          return interaction.reply({
            content: 'Nenhum cargo foi selecionado. Por favor, selecione pelo menos um cargo.',
            flags: 64
          });
        }
        
        // Obter o membro a ser recrutado
        const membro = await interaction.guild.members.fetch(userId);
        
        // Adicionar os cargos ao membro
        await membro.roles.add(selectedRoles);
        
        // Obter os nomes dos cargos para exibir na mensagem
        const roleNames = selectedRoles.map(roleId => {
          const role = interaction.guild.roles.cache.get(roleId);
          return role ? role.name : 'Cargo desconhecido';
        });
        
        // Criar embed para confirmar o recrutamento
        const embed = new EmbedBuilder()
          .setTitle(`${emojis.check} Recrutamento Concluído`)
          .setDescription(`**${membro.user.username}** foi recrutado com sucesso para a equipe!\n\n**Cargos atribuídos:**\n${roleNames.map(name => `• ${name}`).join('\n')}`)
          .setColor(colors.green)
          .setTimestamp()
          .setThumbnail(membro.user.displayAvatarURL({ dynamic: true }))
          .setFooter({ text: "Developed By: Jeallz | © REACE", iconURL: "https://media.discordapp.net/attachments/1400983364747399309/1400985113738874900/GIF-reace.gif?ex=688ea090&is=688d4f10&hm=de78a7c276f372a608c87aa90c3c108d8d798c9220d82e667b7dbd1cd2f47549&=&width=201&height=201" });
        
        // Atualizar a mensagem de interação
        await interaction.update({
          content: '',
          embeds: [embed],
          components: []
        });
        
        // Registrar o recrutamento no arquivo de recrutamentos
        try {
          const recrutadorId = interaction.user.id;
          const recrutamentoPath = path.join(__dirname, '../DataStaff/recrutamento.json');
          let recrutamentoData = {};
          
          if (fs.existsSync(recrutamentoPath)) {
            recrutamentoData = JSON.parse(fs.readFileSync(recrutamentoPath, 'utf8'));
          }
          
          // Incrementar o contador de recrutamentos para este recrutador
          recrutamentoData[recrutadorId] = (recrutamentoData[recrutadorId] || 0) + 1;
          
          // Salvar os dados atualizados
          fs.writeFileSync(recrutamentoPath, JSON.stringify(recrutamentoData, null, 2));
        } catch (recrutamentoError) {
          console.error('Erro ao registrar recrutamento:', recrutamentoError);
        }
        
        // Enviar mensagem no canal de logs
        try {
          const canalLogs = await interaction.guild.channels.fetch(config.idLogs);
          if (canalLogs) {
            const logEmbed = new EmbedBuilder()
              .setTitle(`${emojis.check} Novo Membro Recrutado`)
              .setDescription(`**${membro.user.username}** foi recrutado por **${interaction.user.username}**\n\n**Cargos atribuídos:**\n${roleNames.map(name => `• ${name}`).join('\n')}`)
              .setColor(colors.green)
              .setTimestamp()
              .setThumbnail(membro.user.displayAvatarURL({ dynamic: true }))
              .setFooter({ text: "Developed By: Jeallz | © REACE", iconURL: "https://media.discordapp.net/attachments/1400983364747399309/1400985113738874900/GIF-reace.gif?ex=688ea090&is=688d4f10&hm=de78a7c276f372a608c87aa90c3c108d8d798c9220d82e667b7dbd1cd2f47549&=&width=201&height=201" });
            
            await canalLogs.send({ embeds: [logEmbed] });
          }
        } catch (logError) {
          console.error('Erro ao enviar mensagem de log:', logError);
        }
        
        // Enviar mensagem no canal de boas-vindas
        try {
          const welcomeChannel = await interaction.guild.channels.fetch(config.idWelcome).catch(() => null);
          if (welcomeChannel) {
            const welcomeEmbed = new EmbedBuilder()
              .setTitle(`${emojis.check} Novo Membro na Equipe!`)
              .setDescription(`<@${userId}> foi recrutado como novo membro da equipe!\n\nRecrutador: <@${interaction.user.id}>\nCargos: ${roleNames.map(name => `**${name}**`).join(', ')}`)
              .setColor(colors.primary)
              .setTimestamp()
              .setThumbnail(membro.user.displayAvatarURL({ dynamic: true }))
              .setFooter({ text: "Developed By: Jeallz | © REACE", iconURL: "https://media.discordapp.net/attachments/1400983364747399309/1400985113738874900/GIF-reace.gif?ex=688ea090&is=688d4f10&hm=de78a7c276f372a608c87aa90c3c108d8d798c9220d82e667b7dbd1cd2f47549&=&width=201&height=201" });
            
            await welcomeChannel.send({
              content: `<@&${config.idRecepcionista}> <@${userId}>`,
              embeds: [welcomeEmbed],
              allowedMentions: { roles: [config.idRecepcionista], users: [userId] }
            });
          }
        } catch (welcomeError) {
          console.error('Erro ao enviar mensagem de boas-vindas:', welcomeError);
        }
        
        // Limpar os dados temporários
        if (tempData[storageKey]) {
          delete tempData[storageKey];
          fs.writeFileSync(tempPath, JSON.stringify(tempData, null, 2));
        }
        
      } catch (error) {
        console.error('Erro ao confirmar seleção de cargos:', error);
        await interaction.reply({
          content: 'Ocorreu um erro ao confirmar a seleção de cargos.',
          flags: 64
        });
      }
    }
    
    // Botões de navegação do ranking de recrutamentos
    if (interaction.isButton() && 
        (interaction.customId.startsWith('rank_inicio_') ||
         interaction.customId.startsWith('rank_voltar_') ||
         interaction.customId.startsWith('rank_avancar_'))) {
      
      // Extrair o ID do autor da mensagem original
      const authorId = interaction.customId.split('_')[2];
      
      // Verificar se quem clicou é o autor da mensagem original
      if (interaction.user.id !== authorId) {
        return interaction.reply({
          content: 'Apenas o autor do comando pode navegar por este ranking.',
          flags: 64
        });
      }
      
      try {
        // Determinar a ação e a página atual
        const action = interaction.customId.split('_')[1]; // inicio, voltar ou avancar
        
        // Obter a página atual a partir do footer da embed
        const embed = interaction.message.embeds[0];
        const footerText = embed.footer.text;
        const currentPageMatch = footerText.match(/Página (\d+)\/(\d+)/);
        
        if (!currentPageMatch) return;
        
        const currentPage = parseInt(currentPageMatch[1]) - 1; // Converter para base 0
        const totalPages = parseInt(currentPageMatch[2]);
        
        // Calcular a nova página com base na ação
        let newPage = currentPage;
        
        if (action === 'inicio') {
          newPage = 0;
        } else if (action === 'voltar') {
          newPage = Math.max(0, currentPage - 1);
        } else if (action === 'avancar') {
          newPage = Math.min(totalPages - 1, currentPage + 1);
        }
        
        // Carregar o comando de recrutamento
        const recrutamentoCommand = require('../Commands/PrefixCommands/recrutamento.js');
        
        // Criar uma mensagem temporária para passar para o comando
        const tempMessage = {
          author: interaction.user,
          guild: interaction.guild,
          channel: interaction.channel,
          reply: async (options) => {
            await interaction.update(options);
          }
        };
        
        // Chamar o método rankRecrutamentos com a nova página
        await recrutamentoCommand.rankRecrutamentos(tempMessage, newPage);
        
      } catch (error) {
        console.error('Erro ao navegar pelo ranking:', error);
        await interaction.reply({
          content: 'Ocorreu um erro ao navegar pelo ranking.',
          flags: 64
        });
      }
    }
  }
};