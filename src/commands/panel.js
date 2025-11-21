import {
  SlashCommandBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  StringSelectMenuBuilder,
  PermissionFlagsBits
} from 'discord.js';
import path from 'path';
import { readJSON } from '../utils/jsonStore.js';
import { baseEmbed } from '../utils/embeds.js';
import Config from '../../Config.js';

const ROLES_FILE = path.resolve('data/roles.json');

export const data = new SlashCommandBuilder()
  .setName('panel')
  .setDescription('โพสต์แผงควบคุม: เติมเงิน / เช็คยอด / ซื้อยศ')
  .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild);

export async function handle(interaction) {
  if (!interaction.guild) {
    await interaction.reply({ content: 'ใช้ได้เฉพาะในเซิร์ฟเวอร์', ephemeral: true });
    return;
  }
  const shop = await readJSON(ROLES_FILE, { items: {} });

  const embed = baseEmbed()
    .setTitle('💳 ระบบเติมเงิน & ร้านขายยศ')
    .setDescription([
      `• อัตราแลกเปลี่ยน: **1 THB = ${Config.thbToCreditRate} ${Config.currencyLabel}**`,
      '• ปุ่มด้านล่าง: เติมเงิน / เช็คยอด',
      '• เมนู: เลือกยศที่จะซื้อ'
    ].join(''));

  const btnRow = new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId('btn_topup').setLabel('เติมเงิน').setEmoji('💸').setStyle(ButtonStyle.Success),
    new ButtonBuilder().setCustomId('btn_balance').setLabel('เช็คยอด').setEmoji('📊').setStyle(ButtonStyle.Secondary)
  );

  const select = new StringSelectMenuBuilder()
    .setCustomId('sel_buyrole')
    .setPlaceholder('เลือกยศที่ต้องการซื้อ');

  const options = [];
  for (const [rid, rec] of Object.entries(shop.items)) {
    const role = interaction.guild.roles.cache.get(rid);
    if (!role) continue;
    options.push({
      label: role.name.slice(0, 100),
      value: rid,
      description: `ราคา ${rec.price} ${Config.currencyLabel}`
    });
    if (options.length >= 25) break; // Discord limit
  }
  if (options.length) select.addOptions(options);
  else select.setPlaceholder('ยังไม่มีรายการยศในร้าน').setDisabled(true);

  const selectRow = new ActionRowBuilder().addComponents(select);

  await interaction.reply({ embeds: [embed], components: [btnRow, selectRow] });
}