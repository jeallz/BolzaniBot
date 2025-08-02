const fs = require('fs');
const path = require('path');
const {
  ModalBuilder, TextInputBuilder, TextInputStyle, ActionRowBuilder,
  EmbedBuilder, ButtonBuilder, ButtonStyle, PermissionFlagsBits
} = require('discord.js');
const discordTranscripts = require('discord-html-transcripts');
const emojis = require('../Util/emojis.js');
const colors = require('../Util/colors.js');

module.exports = {
  name: 'interactionCreate',
  async execute(interaction, client) {
    // Botões para iniciar recrutamento ou migração
    if (interaction.isButton() && (interaction.customId === 'recrutar_iniciar' || interaction.customId === 'migrar_iniciar')) {
      // Verifica blacklist
      const blacklistPath = path.join(__dirname, '../DataServer/blacklist.json');
      let blacklist = [];
      if (fs.existsSync(blacklistPath)) {
        blacklist = JSON.parse(fs.readFileSync(blacklistPath, 'utf8'));
      }
      if (blacklist.includes(interaction.user.id)) {
        return interaction.reply({ content: 'Você está impedido de participar do recrutamento.', flags: 64 });
      }

      // Caminho e leitura do arquivo de usuários
      const dataUserPath = path.join(__dirname, '../DataUser/recrutamento.json');
      let dataUser = {};
      if (fs.existsSync(dataUserPath)) {
        dataUser = JSON.parse(fs.readFileSync(dataUserPath, 'utf8'));
      }

      // Define tipo de formulário
      const tipo = interaction.customId === 'recrutar_iniciar' ? 'Recrutamento' : 'Migração';

      // Salva início do formulário em DataUser/recrutamento.json
      dataUser[interaction.user.id] = [
        interaction.user.username,
        "", // Idade
        "", // Área
        "", // Já foi staff
        new Date().toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' }),
        tipo // <-- Salva o tipo
      ];
      fs.writeFileSync(dataUserPath, JSON.stringify(dataUser, null, 2));

      // Notifica nos logs que o usuário iniciou o formulário e envia o JSON
      const dataPath = path.join(__dirname, '../DataServer/recrutamento.json');
      if (fs.existsSync(dataPath)) {
        const config = JSON.parse(fs.readFileSync(dataPath, 'utf8'));
        const canalLogs = await interaction.guild.channels.fetch(config.idLogs).catch(() => null);
        if (canalLogs) {
          await canalLogs.send({
            content: `${emojis.folha} O usuário <@${interaction.user.id}> (\`${interaction.user.id}\`) iniciou o formulário de **${tipo}**.`
          });
        }
      }

      // Salva início do formulário de recrutamento em DataUser/recrutamento.json
      if (interaction.customId === 'recrutar_iniciar') {
        const dataUserPath = path.join(__dirname, '../DataUser/recrutamento.json');
        let dataUser = {};
        if (fs.existsSync(dataUserPath)) {
          dataUser = JSON.parse(fs.readFileSync(dataUserPath, 'utf8'));
        }
        // Salva apenas o início, os outros campos serão preenchidos após o envio do modal
        dataUser[interaction.user.id] = [
          interaction.user.username,
          "", // Idade
          "", // Área
          "", // Já foi staff
          new Date().toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' })
        ];
        fs.writeFileSync(dataUserPath, JSON.stringify(dataUser, null, 2));
      }

      // Modal de recrutamento
      if (interaction.customId === 'recrutar_iniciar') {
        const modal = new ModalBuilder()
          .setCustomId('modal_recrutamento')
          .setTitle('Formulário de Recrutamento')
          .addComponents(
            new ActionRowBuilder().addComponents(
              new TextInputBuilder()
                .setCustomId('jafoistaff')
                .setLabel('Já foi Staff?')
                .setStyle(TextInputStyle.Short)
                .setRequired(true)
            ),
            new ActionRowBuilder().addComponents(
              new TextInputBuilder()
                .setCustomId('idade')
                .setLabel('Qual a Sua Idade?')
                .setStyle(TextInputStyle.Short)
                .setRequired(true)
            ),
            new ActionRowBuilder().addComponents(
              new TextInputBuilder()
                .setCustomId('areas')
                .setLabel('Quais Áreas Deseja Entrar?')
                .setStyle(TextInputStyle.Paragraph)
                .setRequired(true)
            )
          );
        await interaction.showModal(modal);
      }

      // Modal de migração
      if (interaction.customId === 'migrar_iniciar') {
        const modal = new ModalBuilder()
          .setCustomId('modal_migracao')
          .setTitle('Formulário de Migração')
          .addComponents(
            new ActionRowBuilder().addComponents(
              new TextInputBuilder()
                .setCustomId('idade')
                .setLabel('Qual Sua Idade?')
                .setStyle(TextInputStyle.Short)
                .setRequired(true)
            ),
            new ActionRowBuilder().addComponents(
              new TextInputBuilder()
                .setCustomId('servidor_antigo')
                .setLabel('Nome do servidor onde era staff?')
                .setStyle(TextInputStyle.Short)
                .setRequired(true)
            ),
            new ActionRowBuilder().addComponents(
              new TextInputBuilder()
                .setCustomId('areas')
                .setLabel('Quais Áreas Deseja Entrar?')
                .setStyle(TextInputStyle.Paragraph)
                .setRequired(true)
            ),
            new ActionRowBuilder().addComponents(
              new TextInputBuilder()
                .setCustomId('prints')
                .setLabel('Links dos prints dos cargos antigos')
                .setStyle(TextInputStyle.Paragraph)
                .setRequired(true)
            )
          );
        await interaction.showModal(modal);
      }
    }

    // Recebe formulário de recrutamento
    if (interaction.isModalSubmit() && interaction.customId === 'modal_recrutamento') {
      const jaFoiStaff = interaction.fields.getTextInputValue('jafoistaff');
      const idade = interaction.fields.getTextInputValue('idade');
      const areas = interaction.fields.getTextInputValue('areas');
      const dataPath = path.join(__dirname, '../DataServer/recrutamento.json');
      if (!fs.existsSync(dataPath)) return;
      const config = JSON.parse(fs.readFileSync(dataPath, 'utf8'));

      // Atualiza DataUser/recrutamento.json com as respostas e o tipo
      const dataUserPath = path.join(__dirname, '../DataUser/recrutamento.json');
      let dataUser = {};
      if (fs.existsSync(dataUserPath)) {
        dataUser = JSON.parse(fs.readFileSync(dataUserPath, 'utf8'));
      }
      dataUser[interaction.user.id] = [
        interaction.user.username,
        idade,
        areas,
        jaFoiStaff,
        new Date().toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' }),
        "Recrutamento"
      ];
      fs.writeFileSync(dataUserPath, JSON.stringify(dataUser, null, 2));

      // Envia informações em JSON no canal de logs
      const canalLogs = await interaction.guild.channels.fetch(config.idLogs).catch(() => null);
      if (canalLogs) {
        await canalLogs.send({
          content: `${emojis.folha} Informações do formulário enviadas por <@${interaction.user.id}> (\`${interaction.user.id}\`) (Recrutamento):\n\`\`\`json\n${JSON.stringify({ [interaction.user.id]: dataUser[interaction.user.id] }, null, 2)}\n\`\`\``
        });
      }

      const embed = new EmbedBuilder()
        .setTitle('Nova Candidatura de Recrutamento')
        .addFields(
          { name: `${emojis.member} Usuário:`, value: `<@${interaction.user.id}> { ${interaction.user.tag} }` },
          { name: `${emojis.staff} Já foi Staff?`, value: `\`${jaFoiStaff}\`` },
          { name: `${emojis.bolo} Idade`, value: `\`${idade}\`` },
          { name: `${emojis.maleta} Áreas Desejadas`, value: `\`${areas}\`` }
        )
        .setDescription(`# Recrutamento`)
        .setTimestamp()
        .setThumbnail("https://media.discordapp.net/attachments/1400983364747399309/1400985113738874900/GIF-reace.gif?ex=688ea090&is=688d4f10&hm=de78a7c276f372a608c87aa90c3c108d8d798c9220d82e667b7dbd1cd2f47549&=&width=201&height=201")
        .setFooter({ text: "Developed By: Jeallz | © REACE", iconURL: "https://media.discordapp.net/attachments/1400983364747399309/1400985113738874900/GIF-reace.gif?ex=688ea090&is=688d4f10&hm=de78a7c276f372a608c87aa90c3c108d8d798c9220d82e667b7dbd1cd2f47549&=&width=201&height=201" })
        .setColor(colors.primary);

      const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId(`recrutar_aceitar_${interaction.user.id}`)
          .setLabel('Aceitar')
          .setStyle(ButtonStyle.Success),
        new ButtonBuilder()
          .setCustomId(`recrutar_recusar_${interaction.user.id}`)
          .setLabel('Recusar')
          .setStyle(ButtonStyle.Danger)
      );

      try {
        await canalLogs.send({ embeds: [embed], components: [row] });
        await interaction.reply({ content: 'Sua candidatura foi enviada para análise!', flags: 64 });
      } catch (err) {
        if (interaction.replied || interaction.deferred) {
          await interaction.followUp({ content: 'Erro ao enviar sua candidatura. Avise um ADM.', flags: 64 });
        } else {
          await interaction.reply({ content: 'Erro ao enviar sua candidatura. Avise um ADM.', flags: 64 });
        }
      }
    }

    // Recebe formulário de migração
    if (interaction.isModalSubmit() && interaction.customId === 'modal_migracao') {
      const idade = interaction.fields.getTextInputValue('idade');
      const servidorAntigo = interaction.fields.getTextInputValue('servidor_antigo');
      const areas = interaction.fields.getTextInputValue('areas');
      const prints = interaction.fields.getTextInputValue('prints');
      const dataPath = path.join(__dirname, '../DataServer/recrutamento.json');
      if (!fs.existsSync(dataPath)) return;
      const config = JSON.parse(fs.readFileSync(dataPath, 'utf8'));

      // Atualiza DataUser/recrutamento.json com as respostas e o tipo
      const dataUserPath = path.join(__dirname, '../DataUser/recrutamento.json');
      let dataUser = {};
      if (fs.existsSync(dataUserPath)) {
        dataUser = JSON.parse(fs.readFileSync(dataUserPath, 'utf8'));
      }
      dataUser[interaction.user.id] = [
        interaction.user.username,
        idade,
        areas,
        servidorAntigo,
        prints,
        new Date().toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' }),
        "Migração"
      ];
      fs.writeFileSync(dataUserPath, JSON.stringify(dataUser, null, 2));

      // Envia informações em JSON no canal de logs
      const canalLogs = await interaction.guild.channels.fetch(config.idLogs).catch(() => null);
      if (canalLogs) {
        await canalLogs.send({
          content: `${emojis.folha} Informações do formulário enviadas por <@${interaction.user.id}> (\`${interaction.user.id}\`) (Migração):\n\`\`\`json\n${JSON.stringify({ [interaction.user.id]: dataUser[interaction.user.id] }, null, 2)}\n\`\`\``
        });
      }

      const embed = new EmbedBuilder()
        .setTitle('Nova Solicitação de Migração')
        .addFields(
          { name: `${emojis.member} Usuário`, value: `<@${interaction.user.id}> { ${interaction.user.tag} }` },
          { name: `${emojis.bolo} Idade`, value: `\`${idade}\`` },
          { name: `${emojis.home} Servidor Anterior`, value: `\`${servidorAntigo}\`` },
          { name: `${emojis.maleta} Áreas Desejadas`, value: `\`${areas}\`` },
          { name: `${emojis.image} Prints dos Cargos Antigos`, value: prints }
        )
        .setDescription(`# Migração`)
        .setTimestamp()
        .setThumbnail("https://media.discordapp.net/attachments/1400983364747399309/1400985113738874900/GIF-reace.gif?ex=688ea090&is=688d4f10&hm=de78a7c276f372a608c87aa90c3c108d8d798c9220d82e667b7dbd1cd2f47549&=&width=201&height=201")
        .setFooter({ text: "Developed By: Jeallz | © REACE", iconURL: "https://media.discordapp.net/attachments/1400983364747399309/1400985113738874900/GIF-reace.gif?ex=688ea090&is=688d4f10&hm=de78a7c276f372a608c87aa90c3c108d8d798c9220d82e667b7dbd1cd2f47549&=&width=201&height=201" })
        .setColor(colors.primary);

      const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId(`migrar_aceitar_${interaction.user.id}`)
          .setLabel('Aceitar')
          .setStyle(ButtonStyle.Success),
        new ButtonBuilder()
          .setCustomId(`migrar_recusar_${interaction.user.id}`)
          .setLabel('Recusar')
          .setStyle(ButtonStyle.Danger)
      );

      try {
        const canalLogs = await interaction.guild.channels.fetch(config.idLogs);
        await canalLogs.send({ embeds: [embed], components: [row] });
        await interaction.reply({ content: 'Sua solicitação de migração foi enviada para análise!', flags: 64 });
      } catch (err) {
        if (interaction.replied || interaction.deferred) {
          await interaction.followUp({ content: 'Erro ao enviar sua solicitação. Avise um ADM.', flags: 64 });
        } else {
          await interaction.reply({ content: 'Erro ao enviar sua solicitação. Avise um ADM.', flags: 64 });
        }
      }
    }

    // Botões de Aceitar/Recusar no canal de logs (Recrutamento)
    if (interaction.isButton() && (interaction.customId.startsWith('recrutar_aceitar_') || interaction.customId.startsWith('recrutar_recusar_'))) {
      const userId = interaction.customId.split('_').pop();
      const dataPath = path.join(__dirname, '../DataServer/recrutamento.json');
      if (!fs.existsSync(dataPath)) return;
      const config = JSON.parse(fs.readFileSync(dataPath, 'utf8'));

      // Verifica permissão do recrutador
      const recrutadorRole = config.idRecrutador;
      if (!interaction.member.roles.cache.has(recrutadorRole) && !interaction.member.permissions.has(PermissionFlagsBits.Administrator)) {
        return interaction.reply({ content: 'Você não tem permissão para usar este botão.', flags: 64 });
      }

      // Verifica se o usuário não está tentando aceitar seu próprio formulário
      if (interaction.user.id === userId) {
        return interaction.reply({ content: 'Você não pode aceitar seu próprio formulário de recrutamento/migração.', flags: 64 });
      }

      // Busca a mensagem original para editar a embed
      const msg = await interaction.channel.messages.fetch(interaction.message.id);
      const oldEmbed = msg.embeds[0];
      let newEmbed = EmbedBuilder.from(oldEmbed);

      if (interaction.customId.startsWith('recrutar_aceitar_')) {
        try {
          const membro = await interaction.guild.members.fetch(userId);

          // Cria canal de texto privado
          const channelName = `${emojis.maleta}・Recrutamento-${membro.user.username}`;
          const canalLogs = await interaction.guild.channels.fetch(config.idLogs);

          // Busca cargos de ADM
          const adminRole = interaction.guild.roles.cache.find(r => r.permissions.has(PermissionFlagsBits.Administrator));
          let allowedRoles = [config.idRecrutador];
          if (adminRole) allowedRoles.push(adminRole.id);

          const recrutamentoChannel = await interaction.guild.channels.create({
            name: channelName,
            type: 0, // GUILD_TEXT
            parent: canalLogs.parentId || null,
            permissionOverwrites: [
              { id: interaction.guild.id, deny: [PermissionFlagsBits.ViewChannel] },
              { id: membro.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages] },
              { id: interaction.user.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages] },
              { id: config.idRecrutador, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages] },
              ...(adminRole ? [{ id: adminRole.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages] }] : [])
            ]
          });
          console.log('Canal de recrutamento criado:', recrutamentoChannel.id);

          // Atualiza embed para verde
          newEmbed.setColor(colors.green).setTitle(`${emojis.check} Recrutamento Aceito!`);
          await msg.edit({ embeds: [newEmbed], components: [] });
          await interaction.reply({ content: `Recrutamento aceito e canal criado!`, flags: 64 });
          
          // Não enviar mensagem no canal de boas-vindas até segunda ordem

          // ENVIA MENSAGEM COM MENCÕES
          try {
            await recrutamentoChannel.send({
              content: `<@&${config.idRecrutador}> <@${userId}> <@${interaction.user.id}>`,
              allowedMentions: { roles: [config.idRecrutador], users: [userId, interaction.user.id] }
            });
            console.log('Mensagem com menções enviada com sucesso');
          } catch (mentionError) {
            console.error('Erro ao enviar mensagem com menções:', mentionError);
          }

          // ENVIA EMBED NO CANAL COM OS BOTÕES
          try {
            const channelEmbed = new EmbedBuilder()
              .setTitle('Painel do Recrutamento')
              .setDescription('Sua solicitação de recrutamento foi aceita! Aguarde a equipe realizar sua entrevista para finalizar sua integração e lhe atribuir seus novos cargos!')
              .setFooter({ text: "Developed By: Jeallz | © REACE", iconURL: "https://media.discordapp.net/attachments/1400983364747399309/1400985113738874900/GIF-reace.gif?ex=688ea090&is=688d4f10&hm=de78a7c276f372a608c87aa90c3c108d8d798c9220d82e667b7dbd1cd2f47549&=&width=201&height=201" })
              .setTimestamp()
              .setImage("https://media.discordapp.net/attachments/1400983364747399309/1401005079804252250/image.png?ex=688eb328&is=688d61a8&hm=71a20dcd355c64d0d5fcd58387fb5fcddd03dda6fdc07b2931958926ddaa3441&=&format=webp&quality=lossless&width=643&height=114")
              .setColor(colors.primary);

            const channelRow = new ActionRowBuilder().addComponents(
              new ButtonBuilder()
                .setCustomId(`recrutar_fechar_${recrutamentoChannel.id}`)
                .setLabel('Fechar')
                .setStyle(ButtonStyle.Danger),
              new ButtonBuilder()
                .setCustomId(`recrutar_notificar_${userId}`)
                .setLabel('Notificar')
                .setStyle(ButtonStyle.Primary),
              new ButtonBuilder()
                .setCustomId(`recrutar_criarcall_${recrutamentoChannel.id}_${userId}`)
                .setLabel('Criar Call')
                .setStyle(ButtonStyle.Success),
              new ButtonBuilder()
                .setCustomId(`recrutar_deletarcall_${recrutamentoChannel.id}`)
                .setLabel('Deletar Call')
                .setStyle(ButtonStyle.Secondary)
            );

            await recrutamentoChannel.send({ embeds: [channelEmbed], components: [channelRow] });
            console.log('Embed com botões enviada com sucesso');
          } catch (embedError) {
            console.error('Erro ao enviar embed com botões:', embedError);
          }

        } catch (err) {
          if (interaction.replied || interaction.deferred) {
            await interaction.followUp({ content: 'Erro ao criar canal.', flags: 64 });
          } else {
            await interaction.reply({ content: 'Erro ao criar canal.', flags: 64 });
          }
        }
      } else if (interaction.customId.startsWith('recrutar_recusar_')) {
        try {
          // Envia DM para o candidato
          const membro = await interaction.guild.members.fetch(userId);
          
          let dmEnviada = false;
          try {
            await membro.send(`${emojis.x} Sua candidatura no recrutamento foi recusada.`);
            console.log('DM enviada com sucesso para:', userId);
            dmEnviada = true;
          } catch (dmError) {
            console.log('Erro ao enviar DM para:', userId, 'Erro:', dmError.message);
            // Continua o processo mesmo se a DM falhar
          }

          // Atualiza embed para vermelha
          newEmbed.setColor(colors.red).setTitle(`${emojis.x} Recrutamento Recusado!`);
          await msg.edit({ embeds: [newEmbed], components: [] });

          const mensagemResposta = dmEnviada 
            ? `Candidato recusado e notificado por DM.` 
            : `Candidato recusado por <@${interaction.user.id}>. **Não foi possível enviar DM** (usuário tem DMs fechadas).`;
          
          await interaction.reply({ content: mensagemResposta, flags: 64 });


        } catch (err) {
          console.error('Erro ao recusar candidato:', err);
          if (interaction.replied || interaction.deferred) {
            await interaction.followUp({ content: 'Erro ao recusar candidato.', flags: 64 });
          } else {
            await interaction.reply({ content: 'Erro ao recusar candidato.', flags: 64 });
          }
        }
      }
    }

    // Botões de Aceitar/Recusar no canal de logs (Migração)
    if (interaction.isButton() && (interaction.customId.startsWith('migrar_aceitar_') || interaction.customId.startsWith('migrar_recusar_'))) {
      const userId = interaction.customId.split('_').pop();
      const dataPath = path.join(__dirname, '../DataServer/recrutamento.json');
      if (!fs.existsSync(dataPath)) return;
      const config = JSON.parse(fs.readFileSync(dataPath, 'utf8'));

      // Verifica permissão do recrutador
      const recrutadorRole = config.idRecrutador;
      if (!interaction.member.roles.cache.has(recrutadorRole) && !interaction.member.permissions.has(PermissionFlagsBits.Administrator)) {
        return interaction.reply({ content: 'Você não tem permissão para usar este botão.', flags: 64 });
      }

      // Verifica se o usuário não está tentando aceitar seu próprio formulário
      if (interaction.user.id === userId) {
        return interaction.reply({ content: 'Você não pode aceitar seu próprio formulário de recrutamento/migração.', flags: 64 });
      }

      // Busca a mensagem original para editar a embed
      const msg = await interaction.channel.messages.fetch(interaction.message.id);
      const oldEmbed = msg.embeds[0];
      let newEmbed = EmbedBuilder.from(oldEmbed);

      if (interaction.customId.startsWith('migrar_aceitar_')) {
        try {
          const membro = await interaction.guild.members.fetch(userId);

          // Cria canal de texto privado
          const channelName = `${emojis.aviao}・Migração-${membro.user.username}`;
          const canalLogs = await interaction.guild.channels.fetch(config.idLogs);

          // Busca cargos de ADM
          const adminRole = interaction.guild.roles.cache.find(r => r.permissions.has(PermissionFlagsBits.Administrator));
          let allowedRoles = [config.idRecrutador];
          if (adminRole) allowedRoles.push(adminRole.id);

          const migracaoChannel = await interaction.guild.channels.create({
            name: channelName,
            type: 0, // GUILD_TEXT
            parent: canalLogs.parentId || null,
            permissionOverwrites: [
              { id: interaction.guild.id, deny: [PermissionFlagsBits.ViewChannel] },
              { id: membro.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages] },
              { id: interaction.user.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages] },
              { id: config.idRecrutador, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages] },
              ...(adminRole ? [{ id: adminRole.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages] }] : [])
            ]
          });
          console.log('Canal de migração criado:', migracaoChannel.id);

          // Atualiza embed para azul
          newEmbed.setColor(colors.green).setTitle(`${emojis.check} Migração Aceita!`);
          await msg.edit({ embeds: [newEmbed], components: [] });
          
          // Não enviar mensagem no canal de boas-vindas até segunda ordem
          await interaction.reply({ content: `Migração aceita e canal criado!`, flags: 64 });

          // ENVIA MENSAGEM COM MENCÕES
          try {
            await migracaoChannel.send({
              content: `<@&${config.idRecrutador}> <@${userId}> <@${interaction.user.id}>`,
              allowedMentions: { roles: [config.idRecrutador], users: [userId, interaction.user.id] }
            });
            console.log('Mensagem com menções (migração) enviada com sucesso');
          } catch (mentionError) {
            console.error('Erro ao enviar mensagem com menções (migração):', mentionError);
          }

          // ENVIA EMBED NO CANAL COM OS BOTÕES
          try {
            const channelEmbed = new EmbedBuilder()
              .setTitle('Painel da Migração')
              .setDescription('Sua migração foi aceita! Aguarde a equipe realizar sua entrevista para finalizar sua migração e lhe atribuir seus novos cargos!')
              .setFooter({ text: "Developed By: Jeallz | © REACE", iconURL: "https://media.discordapp.net/attachments/1400983364747399309/1400985113738874900/GIF-reace.gif?ex=688ea090&is=688d4f10&hm=de78a7c276f372a608c87aa90c3c108d8d798c9220d82e667b7dbd1cd2f47549&=&width=201&height=201" })
              .setTimestamp()
              .setImage("https://media.discordapp.net/attachments/1400983364747399309/1401005079804252250/image.png?ex=688eb328&is=688d61a8&hm=71a20dcd355c64d0d5fcd58387fb5fcddd03dda6fdc07b2931958926ddaa3441&=&format=webp&quality=lossless&width=643&height=114")
              .setColor(colors.primary);

            const channelRow = new ActionRowBuilder().addComponents(
              new ButtonBuilder()
                .setCustomId(`migrar_fechar_${migracaoChannel.id}`)
                .setLabel('Fechar')
                .setStyle(ButtonStyle.Danger),
              new ButtonBuilder()
                .setCustomId(`migrar_notificar_${userId}`)
                .setLabel('Notificar')
                .setStyle(ButtonStyle.Primary),
              new ButtonBuilder()
                .setCustomId(`migrar_criarcall_${migracaoChannel.id}_${userId}`)
                .setLabel('Criar Call')
                .setStyle(ButtonStyle.Success),
              new ButtonBuilder()
                .setCustomId(`migrar_deletarcall_${migracaoChannel.id}`)
                .setLabel('Deletar Call')
                .setStyle(ButtonStyle.Secondary)
            );

            await migracaoChannel.send({ embeds: [channelEmbed], components: [channelRow] });
            console.log('Embed com botões (migração) enviada com sucesso');
          } catch (embedError) {
            console.error('Erro ao enviar embed com botões (migração):', embedError);
          }

        } catch (err) {
          if (interaction.replied || interaction.deferred) {
            await interaction.followUp({ content: 'Erro ao criar canal.', flags: 64 });
          } else {
            await interaction.reply({ content: 'Erro ao criar canal.', flags: 64 });
          }
        }
      } else if (interaction.customId.startsWith('migrar_recusar_')) {
        try {
          // Envia DM para o candidato
          const membro = await interaction.guild.members.fetch(userId);
          
          let dmEnviada = false;
          try {
            await membro.send(`${emojis.x} Sua solicitação de migração foi recusada.`);
            console.log('DM de migração enviada com sucesso para:', userId);
            dmEnviada = true;
          } catch (dmError) {
            console.log('Erro ao enviar DM de migração para:', userId, 'Erro:', dmError.message);
            // Continua o processo mesmo se a DM falhar
          }

          // Atualiza embed para vermelha
          newEmbed.setColor(colors.red).setTitle(`${emojis.x} Migração Recusada!`);
          await msg.edit({ embeds: [newEmbed], components: [] });

          const mensagemResposta = dmEnviada 
            ? `Migração recusada e notificada por DM.` 
            : `Migração recusada por <@${interaction.user.id}>. **Não foi possível enviar DM** (usuário tem DMs fechadas).`;
          
          await interaction.reply({ content: mensagemResposta, flags: 64 });


        } catch (err) {
          console.error('Erro ao recusar migração:', err);
          if (interaction.replied || interaction.deferred) {
            await interaction.followUp({ content: 'Erro ao recusar migração.', flags: 64 });
          } else {
            await interaction.reply({ content: 'Erro ao recusar migração.', flags: 64 });
          }
        }
      }
    }

    // BOTÕES DO CANAL (Recrutamento e Migração)
    if (interaction.isButton() && (
      interaction.customId.startsWith('recrutar_fechar_') ||
      interaction.customId.startsWith('recrutar_notificar_') ||
      interaction.customId.startsWith('recrutar_criarcall_') ||
      interaction.customId.startsWith('recrutar_deletarcall_') ||
      interaction.customId.startsWith('migrar_fechar_') ||
      interaction.customId.startsWith('migrar_notificar_') ||
      interaction.customId.startsWith('migrar_criarcall_') ||
      interaction.customId.startsWith('migrar_deletarcall_')
    )) {
      // Fechar canal
      if (interaction.customId.startsWith('recrutar_fechar_') || interaction.customId.startsWith('migrar_fechar_')) {
        if (interaction.replied || interaction.deferred) {
          await interaction.followUp({ content: 'Este canal será fechado em 5 segundos. Gerando transcript...', flags: 64 });
        } else {
          await interaction.reply({ content: 'Este canal será fechado em 5 segundos. Gerando transcript...', flags: 64 });
        }
        
        setTimeout(async () => {
          try {
            // Gera o transcript antes de deletar o canal
            const transcript = await discordTranscripts.createTranscript(interaction.channel, {
              limit: -1, // Todas as mensagens
              filename: `transcript-${interaction.channel.name}-${Date.now()}.html`,
              saveImages: true,
              poweredBy: false
            });

            // Busca o canal de logs para enviar o transcript
            const dataPath = path.join(__dirname, '../DataServer/recrutamento.json');
            if (fs.existsSync(dataPath)) {
              const config = JSON.parse(fs.readFileSync(dataPath, 'utf8'));
              const canalLogs = await interaction.guild.channels.fetch(config.idLogs).catch(() => null);
              
              if (canalLogs) {
                const transcriptEmbed = new EmbedBuilder()
                  .setTitle(`${emojis.folha} Transcript do Canal`)
                  .setDescription(`**Canal:** ${interaction.channel.name}\n**Fechado por:** <@${interaction.user.id}>\n**Data:** ${new Date().toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' })}`)
                  .setColor(colors.primary)
                  .setTimestamp()
                  .setFooter({ text: "Developed By: Jeallz | © REACE", iconURL: "https://media.discordapp.net/attachments/1400983364747399309/1400985113738874900/GIF-reace.gif?ex=688ea090&is=688d4f10&hm=de78a7c276f372a608c87aa90c3c108d8d798c9220d82e667b7dbd1cd2f47549&=&width=201&height=201" });

                await canalLogs.send({
                  embeds: [transcriptEmbed],
                  files: [transcript]
                });
              }
            }

            // Deleta o canal após gerar o transcript
            await interaction.channel.delete();
          } catch (e) {
            console.error('Erro ao gerar transcript ou deletar canal:', e);
            // Tenta deletar o canal mesmo se o transcript falhar
            try {
              await interaction.channel.delete();
            } catch (deleteError) {
              console.error('Erro ao deletar canal:', deleteError);
            }
          }
        }, 5000);
      }

      // Notificar membro
      if (interaction.customId.startsWith('recrutar_notificar_') || interaction.customId.startsWith('migrar_notificar_')) {
        const userId = interaction.customId.split('_').pop();
        if (interaction.replied || interaction.deferred) {
          await interaction.followUp({ content: `<@${userId}>`, allowedMentions: { users: [userId] } });
        } else {
          await interaction.reply({ content: `<@${userId}>`, allowedMentions: { users: [userId] } });
        }
      }

      // Criar call
      if (interaction.customId.startsWith('recrutar_criarcall_') || interaction.customId.startsWith('migrar_criarcall_')) {
        const [ , , channelId, userId ] = interaction.customId.split('_');
        const dataPath = path.join(__dirname, '../DataServer/recrutamento.json');
        const config = JSON.parse(fs.readFileSync(dataPath, 'utf8'));
        const canalLogs = await interaction.guild.channels.fetch(config.idLogs);

        // Cria canal de voz na mesma categoria do canal de logs
        const voiceChannel = await interaction.guild.channels.create({
          name: `${emojis.call}・Rec/Mig-${interaction.user.username}`,
          type: 2, // GUILD_VOICE
          parent: canalLogs.parentId || null,
          permissionOverwrites: [
            { id: interaction.guild.id, deny: [PermissionFlagsBits.Connect] },
            { id: userId, allow: [PermissionFlagsBits.Connect, PermissionFlagsBits.ViewChannel] },
            { id: config.idRecrutador, allow: [PermissionFlagsBits.Connect, PermissionFlagsBits.ViewChannel] }
          ]
        });

        // Salva o ID do canal de voz no canal para deletar depois
        if (!global.recrutamentoCalls) global.recrutamentoCalls = {};
        global.recrutamentoCalls[channelId] = voiceChannel.id;

        if (interaction.replied || interaction.deferred) {
          await interaction.followUp({ content: `Canal de voz criado: <#${voiceChannel.id}>`, flags: 64 });
        } else {
          await interaction.reply({ content: `Canal de voz criado: <#${voiceChannel.id}>`, flags: 64 });
        }
      }

      // Deletar call
      if (interaction.customId.startsWith('recrutar_deletarcall_') || interaction.customId.startsWith('migrar_deletarcall_')) {
        const channelId = interaction.customId.split('_').pop();
        if (global.recrutamentoCalls && global.recrutamentoCalls[channelId]) {
          const voiceChannelId = global.recrutamentoCalls[channelId];
          const channel = await interaction.guild.channels.fetch(voiceChannelId).catch(() => null);
          if (channel) await channel.delete();
          delete global.recrutamentoCalls[channelId];
          if (interaction.replied || interaction.deferred) {
            await interaction.followUp({ content: 'Call deletada!', flags: 64 });
          } else {
            await interaction.reply({ content: 'Call deletada!', flags: 64 });
          }
        } else {
          if (interaction.replied || interaction.deferred) {
            await interaction.followUp({ content: 'Nenhuma call encontrada para deletar.', flags: 64 });
          } else {
            await interaction.reply({ content: 'Nenhuma call encontrada para deletar.', flags: 64 });
          }
        }
      }
    }
  }
};