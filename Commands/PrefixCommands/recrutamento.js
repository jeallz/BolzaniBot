const fs = require('fs');
const path = require('path');
const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, PermissionsBitField } = require('discord.js');
const colors = require('../../Util/colors.js');
const emojis = require('../../Util/emojis.js');

module.exports = {
  name: "recrutamento",
  description: "Configura o sistema de recrutamento. Uso: .recrutamento ID_CANAL ID_LOGS ID_CARGO ID_WELCOME ID_RECRUTADOR ID_RECEPCIONISTA | .recrutamento ver @usuário | .recrutamento rank",
  async execute(message, args) {
    // Verificar o subcomando
    if (args[0] === "ver") {
      return this.verRecrutamentos(message, args.slice(1));
    } else if (args[0] === "rank") {
      return this.rankRecrutamentos(message);
    }
    
    // Configuração do sistema de recrutamento
    if (!message.member.permissions.has(PermissionsBitField.Flags.Administrator)) {
      return message.reply("Apenas administradores podem usar este comando.");
    }
    if (args.length < 6) {
      return message.reply("Uso correto: `.recrutamento ID_CANAL ID_LOGS ID_CARGO ID_WELCOME ID_RECRUTADOR ID_RECEPCIONISTA`");
    }
    const [idCanal, idLogs, idCargo, idWelcome, idRecrutador, idRecepcionista] = args;
    const dataPath = path.join(__dirname, '../../DataServer/recrutamento.json');
    const data = { idCanal, idLogs, idCargo, idWelcome, idRecrutador, idRecepcionista };
    fs.writeFileSync(dataPath, JSON.stringify(data, null, 2));

    const embed = new EmbedBuilder()
      .setTitle("Recrutamento de Migração Abertos!")
      .setDescription("<:cdw_yellowcoins:1397045729192579172> Quer fazer parte da equipe ou esta vindo de outro servidor? Então essa é sua chance! \n\n<:YellowDot:1400987988493733888> Estamos recrutando membros para a STAFF!\n<:YellowDot:1400987988493733888> Ser ativo no servidor\n<:YellowDot:1400987988493733888> Ter boa comunicação e responsabilidade\n<:YellowDot:1400987988493733888> Querer ajudar a comunidade crescer.\n\n<:setaparaadireita6:1397042628977098753> Migrando de outro servidor?\n\n<:YellowDot:1400987988493733888> Venha migrar com a Reace! Migrações são bem-vindas aqui!\n<:YellowDot:1400987988493733888> Tá afim de trazer sua família? Está no lugar certo!\n\n<:YellowDot:1400987988493733888> Ajudamos na transição para que todos sejam bem recebidos e integrados com facilidade.\n<:YellowDot:1400987988493733888> Entre com contato com a staff e saiba como participar!\n<:YellowDot:1400987988493733888> Venha fazer parte da equipe e deixe sua marca na comunidade!\n")
      .setImage("https://media.discordapp.net/attachments/1400983364747399309/1400983397232279703/Seja-reace.png?ex=688e9ef6&is=688d4d76&hm=5c06d9ea207686b2b7ea3e1c103d2f93fbcc9d25e2673db79873ee1821987679&=&format=webp&quality=lossless&width=1286&height=402")
      .setTimestamp()
      .setFooter({ text: "Developed By: Jeallz | © REACE", iconURL: "https://media.discordapp.net/attachments/1400983364747399309/1400985113738874900/GIF-reace.gif?ex=688ea090&is=688d4f10&hm=de78a7c276f372a608c87aa90c3c108d8d798c9220d82e667b7dbd1cd2f47549&=&width=201&height=201" })
      .setColor(colors.primary);

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId('recrutar_iniciar')
        .setLabel('Recrutamento')
        .setEmoji(`<a:emoji_15:1397045319610531964>`)
        .setStyle(ButtonStyle.Secondary),
      new ButtonBuilder()
        .setCustomId('migrar_iniciar')
        .setLabel('Migração')
        .setEmoji(`<a:emoji_415:1397045744443326546>`)
        .setStyle(ButtonStyle.Secondary)
    );

    try {
      const canal = await message.guild.channels.fetch(idCanal);
      await canal.send({ embeds: [embed], components: [row] });
      message.reply("Configuração salva e mensagem enviada com sucesso!");
    } catch (err) {
      message.reply("Erro ao enviar a mensagem no canal informado. Verifique o ID do canal.");
    }
  },
  
  // Método para ver os recrutamentos de um usuário específico
  async verRecrutamentos(message, args) {
    // Se não for fornecido um usuário, usar o próprio autor do comando
    let userId;
    
    if (args.length < 1) {
      userId = message.author.id;
    } else {
      // Obter o ID do usuário (seja por menção ou ID direto)
      userId = args[0];
      if (userId.startsWith('<@') && userId.endsWith('>')) {
        userId = userId.slice(2, -1);
        if (userId.startsWith('!')) {
          userId = userId.slice(1);
        }
      }
    }
    
    try {
      // Verificar se o usuário existe no servidor
      const membro = await message.guild.members.fetch(userId);
      
      // Carregar dados de recrutamento
      const dataPath = path.join(__dirname, '../../DataStaff/recrutamento.json');
      let recrutamentoData = {};
      
      if (fs.existsSync(dataPath)) {
        recrutamentoData = JSON.parse(fs.readFileSync(dataPath, 'utf8'));
      }
      
      const recrutamentos = recrutamentoData[userId] || 0;
      
      // Criar embed para mostrar os recrutamentos
      const embed = new EmbedBuilder()
        .setTitle(`${emojis.maleta} Recrutamentos de ${membro.user.username}`)
        .setDescription(`**${membro.user.username}** realizou **${recrutamentos}** recrutamento(s).`)
        .setColor(colors.primary)
        .setTimestamp()
        .setThumbnail(membro.user.displayAvatarURL({ dynamic: true }))
        .setFooter({ text: "Developed By: Jeallz | © REACE", iconURL: "https://media.discordapp.net/attachments/1400983364747399309/1400985113738874900/GIF-reace.gif?ex=688ea090&is=688d4f10&hm=de78a7c276f372a608c87aa90c3c108d8d798c9220d82e667b7dbd1cd2f47549&=&width=201&height=201" });
      
      await message.reply({ embeds: [embed] });
    } catch (error) {
      console.error('Erro ao verificar recrutamentos:', error);
      message.reply("Não foi possível encontrar o usuário especificado. Verifique se o ID ou a menção está correta.");
    }
  },
  
  // Método para mostrar o ranking de recrutamentos
  async rankRecrutamentos(message, page = 0) {
    // Carregar dados de recrutamento
    const dataPath = path.join(__dirname, '../../DataStaff/recrutamento.json');
    let recrutamentoData = {};
    
    if (fs.existsSync(dataPath)) {
      recrutamentoData = JSON.parse(fs.readFileSync(dataPath, 'utf8'));
    }
    
    // Converter os dados para um array e ordenar por número de recrutamentos
    const recrutadores = Object.entries(recrutamentoData)
      .filter(([userId, count]) => count > 0) // Filtrar apenas usuários com recrutamentos
      .sort((a, b) => b[1] - a[1]); // Ordenar do maior para o menor
    
    if (recrutadores.length === 0) {
      return message.reply("Ainda não há recrutamentos registrados.");
    }
    
    // Configuração da paginação
    const itemsPerPage = 10;
    const totalPages = Math.ceil(recrutadores.length / itemsPerPage);
    
    // Garantir que a página esteja dentro dos limites
    if (page < 0) page = 0;
    if (page >= totalPages) page = totalPages - 1;
    
    // Calcular o início e fim dos itens para esta página
    const startIndex = page * itemsPerPage;
    const endIndex = Math.min(startIndex + itemsPerPage, recrutadores.length);
    
    // Criar a descrição do ranking para esta página
    let description = `**🏆 Ranking de Recrutamentos 🏆**\n**Página ${page + 1}/${totalPages}**\n\n`;
    
    // Adicionar os recrutadores desta página
    for (let i = startIndex; i < endIndex; i++) {
      const [userId, count] = recrutadores[i];
      const positionEmoji = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `${i + 1}º`;
      description += `${positionEmoji} <@${userId}> - **${count}** recrutamento(s)\n`;
    }
    
    // Criar embed para mostrar o ranking
    const embed = new EmbedBuilder()
      .setTitle(`${emojis.maleta} Ranking de Recrutamentos`)
      .setDescription(description)
      .setColor(colors.primary)
      .setTimestamp()
      .setFooter({ text: `Página ${page + 1}/${totalPages} • Developed By: Jeallz | © REACE`, iconURL: "https://media.discordapp.net/attachments/1400983364747399309/1400985113738874900/GIF-reace.gif?ex=688ea090&is=688d4f10&hm=de78a7c276f372a608c87aa90c3c108d8d798c9220d82e667b7dbd1cd2f47549&=&width=201&height=201" });
    
    // Criar botões de navegação
    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId(`rank_inicio_${message.author.id}`)
        .setLabel('Inicio')
        .setStyle(ButtonStyle.Primary)
        .setDisabled(page === 0),
      new ButtonBuilder()
        .setCustomId(`rank_voltar_${message.author.id}`)
        .setLabel('Voltar')
        .setStyle(ButtonStyle.Primary)
        .setDisabled(page === 0),
      new ButtonBuilder()
        .setCustomId(`rank_avancar_${message.author.id}`)
        .setLabel('Avançar')
        .setStyle(ButtonStyle.Primary)
        .setDisabled(page === totalPages - 1)
    );
    
    await message.reply({ embeds: [embed], components: [row] });
  }
};