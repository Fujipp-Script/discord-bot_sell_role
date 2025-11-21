import { SlashCommandBuilder, PermissionFlagsBits } from 'discord.js';
import path from 'path';
import { readJSON, writeJSON } from '../utils/jsonStore.js';
import { okEmbed, errorEmbed, infoEmbed } from '../utils/embeds.js';
import Config from '../../Config.js';

const ROLES_FILE = path.resolve('data/roles.json');

export const data = new SlashCommandBuilder()
  .setName('roles')
  .setDescription('จัดการรายการยศสำหรับขาย (admin)')
  .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
  .addSubcommand(sc => sc.setName('list').setDescription('แสดงรายการยศและราคา'))
  .addSubcommand(sc => sc.setName('add').setDescription('เพิ่มรายการยศ')
    .addRoleOption(o => o.setName('role').setDescription('เลือกยศ').setRequired(true))
    .addIntegerOption(o => o.setName('price').setDescription('ราคา (เครดิต)').setRequired(true)))
  .addSubcommand(sc => sc.setName('setprice').setDescription('แก้ไขราคา')
    .addRoleOption(o => o.setName('role').setDescription('ยศ').setRequired(true))
    .addIntegerOption(o => o.setName('price').setDescription('ราคาใหม่ (เครดิต)').setRequired(true)))
  .addSubcommand(sc => sc.setName('remove').setDescription('ลบรายการยศ')
    .addRoleOption(o => o.setName('role').setDescription('ยศ').setRequired(true)));

export async function handle(interaction) {
  const sub = interaction.options.getSubcommand();
  const db = await readJSON(ROLES_FILE, { items: {} });

  if (sub === 'list') {
    const lines = Object.entries(db.items).map(([rid, rec]) => `• <@&${rid}> — **${rec.price} ${Config.currencyLabel}**`);
    await interaction.reply({ embeds: [infoEmbed('รายการยศ', lines.length ? lines.join('\n') : 'ยังไม่มีรายการ')], ephemeral: true });
    return;
  }

  if (sub === 'add') {
    const role = interaction.options.getRole('role', true);
    const price = interaction.options.getInteger('price', true);
    db.items[role.id] = { price };
    await writeJSON(ROLES_FILE, db);
    await interaction.reply({ embeds: [okEmbed('เพิ่มรายการสำเร็จ', `<@&${role.id}> = ${price} ${Config.currencyLabel}`)], ephemeral: true });
    return;
  }

  if (sub === 'setprice') {
    const role = interaction.options.getRole('role', true);
    const price = interaction.options.getInteger('price', true);
    if (!db.items[role.id]) {
      await interaction.reply({ embeds: [errorEmbed('ไม่พบรายการ', 'โปรดเพิ่มด้วย /roles add ก่อน')], ephemeral: true });
      return;
    }
    db.items[role.id].price = price;
    await writeJSON(ROLES_FILE, db);
    await interaction.reply({ embeds: [okEmbed('แก้ไขราคาแล้ว', `<@&${role.id}> = ${price} ${Config.currencyLabel}`)], ephemeral: true });
    return;
  }

  if (sub === 'remove') {
    const role = interaction.options.getRole('role', true);
    if (!db.items[role.id]) {
      await interaction.reply({ embeds: [errorEmbed('ไม่พบรายการ', 'ไม่มีรายการนี้อยู่แล้ว')], ephemeral: true });
      return;
    }
    delete db.items[role.id];
    await writeJSON(ROLES_FILE, db);
    await interaction.reply({ embeds: [okEmbed('ลบรายการแล้ว', `<@&${role.id}> ถูกนำออกจากร้าน`)], ephemeral: true });
    return;
  }
}