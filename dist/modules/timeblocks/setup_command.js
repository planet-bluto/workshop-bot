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
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
const base_1 = require("./base");
const CMD_NAME = "timeblock_channel_setup";
exports.default = [
    CMD_NAME,
    [
        new discord_js_1.SlashCommandBuilder()
            .setName(CMD_NAME)
            .setDescription("Sets up Timeblock Channel (Admin Only)")
            .setDefaultMemberPermissions(discord_js_1.PermissionFlagsBits.Administrator)
            .setContexts(discord_js_1.InteractionContextType.Guild),
        (interaction) => __awaiter(void 0, void 0, void 0, function* () {
            const reply = (content, ephemeral = false) => ((interaction.replied || interaction.deferred) ? interaction.editReply({
                content,
            }) : interaction.reply(Object.assign({ content }, (!ephemeral && { flags: discord_js_1.MessageFlags.Ephemeral }))));
            const isMod = interaction.member.permissions.has(discord_js_1.PermissionFlagsBits.Administrator);
            if (!isMod) {
                yield reply("**You must be an administrator to execute this command!**");
                return;
            }
            yield interaction.deferReply({ flags: discord_js_1.MessageFlags.Ephemeral });
            const dayButtonFunction = (day, timeblock, label = day) => ({
                type: discord_js_1.ComponentType.Button,
                custom_id: "TIMEBLOCK_" + day + "_" + timeblock,
                style: day.startsWith("ALL.") ? day.endsWith("ADD") ? discord_js_1.ButtonStyle.Success : discord_js_1.ButtonStyle.Danger : discord_js_1.ButtonStyle.Primary,
                label: label
            });
            for (const timeblock of base_1.TIMEBLOCKS) {
                print("timeblock: ", timeblock);
                const { startTimeSec, endTimeSec } = (0, base_1.getTimeblockInfo)(timeblock);
                yield interaction.channel.send({
                    content: `# ${timeblock} BLOCK (<t:${startTimeSec}:t> - <t:${endTimeSec}:t>)`,
                    components: [
                        {
                            type: discord_js_1.ComponentType.ActionRow,
                            components: base_1.WEEKDAYS.slice(0, 5).map(day => dayButtonFunction(day, timeblock))
                        },
                        {
                            type: discord_js_1.ComponentType.ActionRow,
                            components: [...base_1.WEEKDAYS.slice(5).map(day => ([day, timeblock])), ["ALL.ADD", timeblock, "+ ALL"], ["ALL.REMOVE", timeblock, "- ALL"]].map((args) => dayButtonFunction(...args))
                        }
                    ]
                });
            }
            yield interaction.channel.send({
                content: `### Clear All Timeblock Roles`,
                components: [
                    {
                        type: discord_js_1.ComponentType.ActionRow,
                        components: [dayButtonFunction("ALL.REMOVE", "ALL", "Clear All!")]
                    }
                ]
            });
            yield reply("Should be done...");
        })
    ]
];
