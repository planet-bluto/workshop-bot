"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
const client_1 = require("./client");
const forward_to_wips_1 = __importDefault(require("./forward_to_wips"));
const setup_command_1 = __importDefault(require("./timeblocks/setup_command"));
const announcement_drafter_1 = __importDefault(require("./announcement_drafter"));
const announcement_drafter_2 = require("./announcement_drafter");
const worklog_1 = require("./commands/worklog");
const leaderboard_1 = require("./commands/leaderboard");
const commands = new Map([
    forward_to_wips_1.default,
    setup_command_1.default,
    announcement_drafter_1.default,
    worklog_1.WorkLogCommand,
    leaderboard_1.LeaderboardCommand,
    announcement_drafter_2.previewCommand, announcement_drafter_2.publishCommand
]);
const rest = new discord_js_1.REST().setToken(process.env.TOKEN);
(() => __awaiter(void 0, void 0, void 0, function* () {
    try {
        console.log(`Refreshing application commands.`);
        // The put method is used to fully refresh all commands in the guild with the current set
        const data = yield rest.put(discord_js_1.Routes.applicationGuildCommands(process.env.CLIENT_ID, process.env.GUILD_ID), { body: Array.from(commands.values()).map(entry => entry[0].toJSON()) });
        console.log(`Successfully reloaded ${data.length} application commands.`);
    }
    catch (error) {
        // And of course, make sure you catch and log any errors!
        console.error(error);
    }
}))();
client_1.client.on(discord_js_1.Events.InteractionCreate, (interaction) => {
    if (!interaction.isCommand()) {
        return;
    }
    if (interaction.guildId != process.env.GUILD_ID) {
        return;
    }
    if ((interaction === null || interaction === void 0 ? void 0 : interaction.commandName) == undefined)
        return;
    // print("interaction.commandName: ", interaction.commandName)
    const command = commands.get(interaction.commandName);
    if (command == undefined) {
        return;
    }
    command[1](interaction);
});
