import {
  SlashCommandBuilder,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  ActionRowBuilder
} from 'discord.js';
import path from 'path';
import { readJSON, writeJSON } from '../utils/jsonStore.js';
import { okEmbed, errorEmbed } from '../utils/embeds.js';
import Config from '../../Config.js';
import { redeemEnvelope } from '../providers/truewallet.js';

const CREDITS_FILE = path.resolve('data/credits.json');
const REDEEMED_FILE = path.resolve('data/redeemed.json');

export const data = new SlashCommandBuilder()
  .setName('redeem')
  .setDescription('เติมเครดิตด้วยลิงก์/โค้ดซอง TrueWallet')
  .addStringOption(o =>
    o.setName('code')
     .setDescription('วางลิงก์/โค้ดซองได้เลย (ถ้าไม่ใส่ จะเปิด modal ให้กรอก)')
     .setRequired(false)
  );

export async function handle(interaction) {
  const code = interaction.options.getString('code');
  if (!code) return openModal(interaction);
  await processCode(interaction, code);
}

// 👉 ใช้เรียกจากปุ่มใน Panel
export async function openModal(interaction) {
  const modal = new ModalBuilder()
    .setCustomId('modal_redeem')
    .setTitle('เติมเครดิตด้วยซอง TrueWallet');

  const field = new TextInputBuilder()
    .setCustomId('redeem_code')
    .setLabel('วางลิงก์/โค้ดซอง')
    .setStyle(TextInputStyle.Paragraph)
    .setRequired(true);

  const row = new ActionRowBuilder().addComponents(field);
  modal.addComponents(row);
  await interaction.showModal(modal);
}

export async function handleModal(interaction) {
  const code = interaction.fields.getTextInputValue('redeem_code');
  await processCode(interaction, code);
}

async function processCode(interaction, code) {
  await interaction.deferReply({ ephemeral: true });
  const userId = interaction.user.id;
  try {
    const { transactionId, amountTHB, message } = await redeemEnvelope({ linkOrCode: code.trim(), userId });

    const redeemed = await readJSON(REDEEMED_FILE, { ids: [] });
    if (redeemed.ids.includes(transactionId)) {
      await interaction.editReply({ embeds: [errorEmbed('ใช้ซองนี้แล้ว', 'ลิงก์/โค้ดดังกล่าวถูกใช้ไปก่อนหน้าแล้วครับ')] });
      return;
    }

    const credit = Math.floor(amountTHB * (Config.thbToCreditRate || 1));

    const credits = await readJSON(CREDITS_FILE, { users: {} });
    credits.users[userId] ||= { balance: 0, history: [] };
    credits.users[userId].balance += credit;
    credits.users[userId].history.push({ at: Date.now(), type: 'topup', credit, thb: amountTHB, transactionId });
    await writeJSON(CREDITS_FILE, credits);

    redeemed.ids.push(transactionId);
    await writeJSON(REDEEMED_FILE, redeemed);

    await interaction.editReply({
      embeds: [
        okEmbed('เติมเครดิตสำเร็จ', `ได้รับ **${credit} ${Config.currencyLabel}**
ข้อความ: ${message}`)
          .addFields(
            { name: 'ยอดใหม่', value: `**${credits.users[userId].balance} ${Config.currencyLabel}**`, inline: true },
            { name: 'อัตราแลกเปลี่ยน', value: `1 THB = ${Config.thbToCreditRate} ${Config.currencyLabel}`, inline: true }
          )
      ]
    });
  } catch (e) {
    await interaction.editReply({ embeds: [errorEmbed('เติมเครดิตไม่สำเร็จ', String(e.message || e))] });
  }
}