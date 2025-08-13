const { Client, GatewayIntentBits, Collection, ActivityType, Events, AttachmentBuilder, ButtonBuilder, ActionRowBuilder, ButtonStyle } = require('discord.js')
const Discord = require('discord.js');
const { REST, Routes } = require('discord.js');
const Colors = require('colors');
const fs = require('fs');
const path = require('path');

const dotenv = require('dotenv')
dotenv.config()
const { TOKEN, CLIENT_ID } = process.env

const client = new Discord.Client({
    intents: [
        GatewayIntentBits.Guilds, 
        GatewayIntentBits.GuildMembers,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent
    ] 
});

client.commands = new Collection();

// ...existing code...
const prefixData = require('./Util/prefix.json');
const prefix = prefixData.prefix;

// Carregar comandos por prefixo
const prefixCommandsPath = path.join(__dirname, "Commands/PrefixCommands");
const prefixCommandFiles = fs.existsSync(prefixCommandsPath)
  ? fs.readdirSync(prefixCommandsPath).filter(file => file.endsWith(".js"))
  : [];

client.prefixCommands = new Collection();

for (const file of prefixCommandFiles) {
  const filePath = path.join(prefixCommandsPath, file);
  const command = require(filePath);
  if ("name" in command && "execute" in command) {
    client.prefixCommands.set(command.name, command);
  } else {
    console.log(`O comando por prefixo em ${filePath} está sem "name" ou "execute".`);
  }
}

// Listener para comandos por prefixo
client.on('messageCreate', async (message) => {
  if (message.author.bot || !message.content.startsWith(prefix)) return;

  const args = message.content.slice(prefix.length).trim().split(/ +/);
  const commandName = args.shift().toLowerCase();

  const command = client.prefixCommands.get(commandName);
  if (!command) return;

  try {
    await command.execute(message, args);
  } catch (error) {
    console.error(error);
    await message.reply('Houve um erro ao executar este comando!');
  }
});
// ...existing code...

const commandsPath = path.join(__dirname, "Commands/SlashCommands");
const commandFiles = fs.readdirSync(commandsPath).filter(file => file.endsWith(".js"));

for (const file of commandFiles){
    const filePath = path.join(commandsPath, file);
    const command = require(filePath);
    if ("data" in command && "execute" in command) {
        client.commands.set(command.data.name, command);
    } else  {
        console.log(`Esse comando em ${filePath} está com "data" ou com "execute ausentes"`);
    } 
}

const eventsPath = path.join(__dirname, "Events")
const eventFiles = fs.readdirSync(eventsPath).filter(file => file.endsWith(".js"))

for (const file of eventFiles) {
    const filePath = path.join(eventsPath, file)
    const event = require(filePath)
    if (event.once) {
        client.once(event.name, (...args) => event.execute(...args, client))
    } else {
        client.on(event.name, (...args) => event.execute(...args, client))
    }
}

const commandsFiles = fs.readdirSync(commandsPath).filter(file => file.endsWith('.js'));

const commands = []

for (const file of commandsFiles){
    const command = require(`./Commands/SlashCommands/${file}`);
    commands.push(command.data.toJSON());
}

const rest = new REST({version: '10'}).setToken(TOKEN);

(async () => {
    try {
        console.log(`Resetando ${commands.length} comandos...`.yellow);
        const data = await rest.put(
            Routes.applicationCommands(CLIENT_ID),
          { body: commands },
            console.log(`${commands.length} registrados com sucesso!`.green)
        )
    } catch (error){
        console.error(error.red);
    }
})();

client.once(Discord.Events.ClientReady, async (c) => {
    console.log(`Pronto! Login realizado como ${c.user.username}.`.magenta);
});

client.on('interactionCreate', async (interaction) => {
  if (!interaction.isChatInputCommand()) return;

  const command = client.commands.get(interaction.commandName);
  if (!command) return;

  try {
    await command.execute(interaction);
  } catch (error) {
    console.error(error);
    if (interaction.replied || interaction.deferred) {
      await interaction.followUp({ content: 'Houve um erro ao executar este comando!', flags: 64 });
    } else {
      await interaction.reply({ content: 'Houve um erro ao executar este comando!', flags: 64 });
    }
  }
});

const statusMessages = [
    "discord.gg/reace",
    "Abra tickets no canal de atendimentos",
    "A Melhor Comunidade do Discord",
    "jeallz.space",
    "nxtbots.com.br",
    "38 fura mas não mata malandro"
];

let currentIndex = 0;

client.once('ready', async (c) => {
  client.user.setStatus('dnd');

  function atualizarStatus() {
    const status = statusMessages[currentIndex];
    client.user.setActivity(status, { type: ActivityType.Custom });

    currentIndex = (currentIndex + 1) % statusMessages.length;
  }

  atualizarStatus();
  setInterval(atualizarStatus, 10000);
})

client.login(TOKEN);

function random(items){
    let index = Math.floor(Math.random() * items.length);
    return items[index];
};