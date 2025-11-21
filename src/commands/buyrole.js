import { SlashCommandBuilder, PermissionFlagsBits } from 'discord.js';
import path from 'path';
import { readJSON, writeJSON } from '../utils/jsonStore.js';
import { okEmbed, errorEmbed } from '../utils/embeds.js';
import Config from '../../Config.js';

const CREDITS_FILE = path.resolve('data/credits.json');
const ROLES_FILE = path.resolve('data/roles.json');

export const data = new SlashCommandBuilder()
  .setName('buyrole')
  .setDescription('ซื้อยศด้วยเครดิต')
  .addRoleOption(o => o.setName('role').setDescription('ยศที่ต้องการซื้อ').setRequired(true));

export async function handle(interaction) {
  const role = interaction.options.getRole('role', true);
  return buyWithRoleId(interaction, role.id);
}

// 👉 เรียกจากเมนูเลือกยศใน Panel
export async function buyWithRoleId(interaction, roleId) {
  if (!interaction.guild) {
    await interaction.reply({ embeds: [errorEmbed('ใช้ได้ในเซิร์ฟเวอร์เท่านั้น')], ephemeral: true });
    return;
  }

  const role = await interaction.guild.roles.fetch(roleId).catch(() => null);
  if (!role) {
    await interaction.reply({ embeds: [errorEmbed('ไม่พบยศ', 'อาจถูกลบหรือแก้ไขแล้ว')], ephemeral: true });
    return;
  }

  const me = await interaction.guild.members.fetchMe();
  if (!me.permissions.has(PermissionFlagsBits.ManageRoles)) {
    await interaction.reply({ embeds: [errorEmbed('บอทไม่มีสิทธิ์', 'ต้องมีสิทธิ์ Manage Roles')], ephemeral: true });
    return;
  }
  if (me.roles.highest.comparePositionTo(role) <= 0) {
    await interaction.reply({ embeds: [errorEmbed('ไม่สามารถให้ยศนี้ได้', 'ตำแหน่งยศของบอทต้องสูงกว่ายศที่ขาย')], ephemeral: true });
    return;
  }

  const shop = await readJSON(ROLES_FILE, { items: {} });
  const item = shop.items[role.id];
  if (!item) {
    await interaction.reply({ embeds: [errorEmbed('ยศนี้ยังไม่ได้ตั้งขาย', 'ใช้ /roles add เพื่อตั้งราคา')], ephemeral: true });
    return;
  }

  const credits = await readJSON(CREDITS_FILE, { users: {} });
  credits.users[interaction.user.id] ||= { balance: 0, history: [] };

  if (credits.users[interaction.user.id].balance < item.price) {
    await interaction.reply({ embeds: [errorEmbed('เครดิตไม่พอ', `ต้องการ ${item.price} ${Config.currencyLabel}`)], ephemeral: true });
    return;
  }

  credits.users[interaction.user.id].balance -= item.price;
  credits.users[interaction.user.id].history.push({ at: Date.now(), type: 'buy', credit: -item.price, roleId: role.id });
  await writeJSON(CREDITS_FILE, credits);

  const member = await interaction.guild.members.fetch(interaction.user.id);
  await member.roles.add(role.id, 'Buy role');

  await interaction.reply({
    embeds: [okEmbed('ซื้อยศสำเร็จ', `ได้รับยศ <@&${role.id}>
คงเหลือ **${credits.users[interaction.user.id].balance} ${Config.currencyLabel}**`)],
    ephemeral: true
  });
}