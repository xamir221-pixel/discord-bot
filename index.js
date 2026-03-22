const {
    Client,
    GatewayIntentBits,
    SlashCommandBuilder,
    Routes,
    REST,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    ChannelType,
    PermissionsBitField
} = require('discord.js');

const TOKEN = process.env.TOKEN; // 🔴 RESET TOKEN
const CLIENT_ID = '1485110713218371604';

const client = new Client({
    intents: [GatewayIntentBits.Guilds]
});

client.once('ready', () => {
    console.log(`✅ Logged in as ${client.user.tag}`);
});

// Slash command
const commands = [
    new SlashCommandBuilder()
        .setName('sell')
        .setDescription('Post a clip for sale')
        .addStringOption(o =>
            o.setName('title')
             .setDescription('Clip title')
             .setRequired(true)
        )
        .addStringOption(o =>
            o.setName('price')
             .setDescription('Price')
             .setRequired(true)
        )
        .addUserOption(o =>
            o.setName('seller')
             .setDescription('Select the seller')
             .setRequired(true)
        )
        .addAttachmentOption(o =>
            o.setName('clip')
             .setDescription('Upload the clip')
             .setRequired(true)
        )
].map(cmd => cmd.toJSON());

// Register commands
const rest = new REST({ version: '10' }).setToken(TOKEN);

(async () => {
    await rest.put(Routes.applicationCommands(CLIENT_ID), { body: commands });
    console.log('✅ Commands registered');
})();

// Interaction handler
client.on('interactionCreate', async interaction => {

    // SELL COMMAND
    if (interaction.isChatInputCommand() && interaction.commandName === 'sell') {

        const title = interaction.options.getString('title');
        const price = interaction.options.getString('price');
        const seller = interaction.options.getUser('seller');
        const clip = interaction.options.getAttachment('clip');

        await interaction.deferReply();

        const row = new ActionRowBuilder().addComponents(
            new ButtonBuilder()
                .setCustomId(`buy_${seller.id}`)
                .setLabel('🛒 Purchase')
                .setStyle(ButtonStyle.Success)
        );

        // ✅ CLEAN TEXT (NO EMBED)
        await interaction.editReply({
            content: `**${title}**\nPrice: $${price}\nSeller: ${seller}`,
            files: [clip.url],
            components: [row]
        });
    }

    // BUTTONS
    if (interaction.isButton()) {

        if (interaction.customId.startsWith('buy_')) {

            const sellerId = interaction.customId.split('_')[1];

            const channel = await interaction.guild.channels.create({
                name: `ticket-${interaction.user.username}`,
                type: ChannelType.GuildText,
                permissionOverwrites: [
                    {
                        id: interaction.guild.id,
                        deny: [PermissionsBitField.Flags.ViewChannel]
                    },
                    {
                        id: interaction.user.id,
                        allow: [PermissionsBitField.Flags.ViewChannel]
                    },
                    {
                        id: sellerId,
                        allow: [PermissionsBitField.Flags.ViewChannel]
                    }
                ]
            });

            const closeRow = new ActionRowBuilder().addComponents(
                new ButtonBuilder()
                    .setCustomId('close_ticket')
                    .setLabel('🔒 Close Ticket')
                    .setStyle(ButtonStyle.Danger)
            );

            await channel.send({
                content: `🧾 **Purchase Ticket**\nBuyer: <@${interaction.user.id}>\nSeller: <@${sellerId}>`,
                components: [closeRow]
            });

            await interaction.reply({
                content: `✅ Ticket created: ${channel}`,
                ephemeral: true
            });
        }

        if (interaction.customId === 'close_ticket') {
            await interaction.channel.delete();
        }
    }
});

client.login(TOKEN);