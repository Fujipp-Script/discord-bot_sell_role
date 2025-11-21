import { REST, Routes } from 'discord.js';
import Config from '../Config.js';
import * as redeem from './commands/redeem.js';
import * as balance from './commands/balance.js';
import * as roles from './commands/roles.js';
import * as buyrole from './commands/buyrole.js';
import * as panel from './commands/panel.js'; // ✅ เพิ่ม

export async function registerCommands() {
  const commands = [redeem.data, balance.data, roles.data, buyrole.data, panel.data].map(c => c.toJSON());
  const rest = new REST({ version: '10' }).setToken(Config.token);
  await rest.put(
    Routes.applicationGuildCommands(Config.clientId, Config.guildId),
    { body: commands }
  );
}