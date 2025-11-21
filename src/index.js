import { Client, GatewayIntentBits, Events, InteractionType } from 'discord.js';
import Config from '../Config.js';
import { registerCommands } from './register.js';

import * as redeem from './commands/redeem.js';
import * as balance from './commands/balance.js';
import * as roles from './commands/roles.js';
import * as buyrole from './commands/buyrole.js';
import * as panel from './commands/panel.js';

const client = new Client({ intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMembers] });

client.once(Events.ClientReady, async (c) => {
  console.log(`✅ Ready as ${c.user.tag}`);
  try {
    await registerCommands();
    console.log('✅ Commands registered');
  } catch (e) {
    console.error('❌ Register error:', e);
  }
});

client.on(Events.InteractionCreate, async (interaction) => {
  try {
    // Slash commands
    if (interaction.isChatInputCommand()) {
      const name = interaction.commandName;
      if (name === 'redeem') return redeem.handle(interaction);
      if (name === 'balance') return balance.handle(interaction);
      if (name === 'roles') return roles.handle(interaction);
      if (name === 'buyrole') return buyrole.handle(interaction);
      if (name === 'panel') return panel.handle(interaction);
    }

    // Modal: redeem
    if (interaction.type === InteractionType.ModalSubmit && interaction.customId === 'modal_redeem') {
      return redeem.handleModal(interaction);
    }

    // Panel: Buttons
    if (interaction.isButton()) {
      if (interaction.customId === 'btn_topup') return redeem.openModal(interaction);
      if (interaction.customId === 'btn_balance') return balance.handle(interaction);
    }

    // Panel: Select menu (ซื้อยศ)
    if (interaction.isStringSelectMenu() && interaction.customId === 'sel_buyrole') {
      const roleId = interaction.values?.[0];
      if (roleId) return buyrole.buyWithRoleId(interaction, roleId);
    }
  } catch (e) {
    console.error(e);
    if (interaction.isRepliable()) {
      const msg = typeof e?.message === 'string' ? e.message : 'เกิดข้อผิดพลาดไม่ทราบสาเหตุ';
      await interaction.reply({ content: `❌ ${msg}`, ephemeral: true }).catch(() => {});
    }
  }
});

client.login(Config.token);