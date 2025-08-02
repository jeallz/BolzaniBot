module.exports = {
  name: "ping",
  description: "Responde com Pong!",
  async execute(message, args) {
    await message.reply(`Meu ping é: \`${message.client.ws.ping} Ms\``);
  }
};