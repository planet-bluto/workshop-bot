"use strict";
// const print = console.log
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.client = void 0;
const discord_js_1 = require("discord.js");
// import { getLeaderboard } from './levels/api';
exports.client = new discord_js_1.Client({ intents: Object.values(discord_js_1.GatewayIntentBits).filter(entry => typeof (entry) == "number") }); // <= fuck you discord
exports.client.on(discord_js_1.Events.ClientReady, (readyClient) => __awaiter(void 0, void 0, void 0, function* () {
    console.log(`Logged in as ${readyClient.user.username}!`);
    // print("Leaderboard: ", (await getLeaderboard()))
}));
// client.on(Events.InteractionCreate, async interaction => {
//   if (!interaction.isChatInputCommand()) return
//   if (interaction.commandName === 'ping') {
//     await interaction.reply('Pong!')
//   }
// })
exports.client.login(process.env.TOKEN);
