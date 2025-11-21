import { SlashCommandBuilder } from 'discord.js';
import path from 'path';
import { readJSON } from '../utils/jsonStore.js';
import { infoEmbed } from '../utils/embeds.js';
import Config from '../../Config.js';

const CREDITS_FILE = path.resolve('data/credits.json');

export const data = new SlashCommandBuilder()
  .setName('balance')
  .setDescription('ดูยอดเครดิตของตนเอง');

export async function handle(interaction) {
  const credits = await readJSON(CREDITS_FILE, { users: {} });
  const bal = credits.users[interaction.user.id]?.balance || 0;
  await interaction.reply({
    embeds: [infoEmbed('ยอดคงเหลือ', `คุณมียอด **${bal} ${Config.currencyLabel}**`)],
    ephemeral: true
  });
}