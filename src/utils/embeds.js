import { EmbedBuilder } from 'discord.js';
import Config from '../../Config.js';


export function baseEmbed() {
return new EmbedBuilder()
.setColor(Config.brandColor)
.setFooter({ text: Config.shopName })
.setTimestamp(new Date());
}


export function okEmbed(title, desc) {
return baseEmbed().setTitle(`✅ ${title}`).setDescription(desc ?? null);
}


export function errorEmbed(title, desc) {
return baseEmbed().setTitle(`❌ ${title}`).setDescription(desc ?? null);
}


export function infoEmbed(title, desc) {
return baseEmbed().setTitle(`ℹ️ ${title}`).setDescription(desc ?? null);
}