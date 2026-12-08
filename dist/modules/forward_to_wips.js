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
const client_1 = require("./client");
const CMD_NAME = 'Forward to WIPs Channel';
let USER_FORWARD_TIMES = new Map();
// Reminder to thread OP...
client_1.client.on("threadCreate", (thread, newlyCreated) => __awaiter(void 0, void 0, void 0, function* () {
    print("newlyCreated (idk what this means): ", newlyCreated);
    if (!newlyCreated) {
        return;
    }
    if (thread.parentId == process.env.PROJECTS_CHANNEL_ID) {
        const msg = yield thread.send({ content: `<@${thread.ownerId}> **Remember, you can forward pivotal progress points directly to <#${process.env.WIPS_CHANNEL_ID}> that links back to here**\n-# **This message will delete after you send another message...** (or it might stay here if the bot crashes LMAO- ping blu if that happens)` });
        const collector = thread.createMessageCollector({ max: 1 });
        collector.on("collect", () => __awaiter(void 0, void 0, void 0, function* () {
            yield msg.delete();
            collector.stop("Did what it needed to do.");
        }));
    }
}));
exports.default = [
    CMD_NAME,
    [
        new discord_js_1.ContextMenuCommandBuilder()
            .setName(CMD_NAME)
            .setType(discord_js_1.ApplicationCommandType.Message)
            .setContexts(discord_js_1.InteractionContextType.Guild),
        (interaction) => __awaiter(void 0, void 0, void 0, function* () {
            const reply = (content, success = false) => interaction.reply(Object.assign({ content }, (!success && { flags: discord_js_1.MessageFlags.Ephemeral })));
            if (interaction.user.id != interaction.targetMessage.channel.ownerId) {
                yield reply("⚠ **You can only forward your messages if you are the OP!**");
                return;
            }
            if (interaction.user.id != interaction.targetMessage.author.id) {
                yield reply("⚠ **You can only forward your own messages!**");
                return;
            }
            const last_forwarded_time = USER_FORWARD_TIMES.get(interaction.user.id);
            if (last_forwarded_time != undefined && (Date.now() - last_forwarded_time) < (3600000 * 6)) {
                yield reply("⚠ **You must wait 6 hours before using this feature again!**");
                return;
            }
            const wipsChannel = (yield client_1.client.channels.fetch(process.env.WIPS_CHANNEL_ID));
            if (wipsChannel == undefined) {
                yield reply(`❌ **Error forwarding :(**\n\`\`\`py\n# Couldn't fetch wips channel...\n\`\`\``);
                return;
            }
            const forwardedMsg = yield interaction.targetMessage.forward(wipsChannel);
            yield wipsChannel.send({ content: `## ⤵️  <@${interaction.user.id}>  ➡️  ${interaction.targetMessage.url}` });
            USER_FORWARD_TIMES.set(interaction.user.id, Date.now());
            yield reply(`✅ **Forwarded to wips! ${forwardedMsg.url}**`, true);
            return;
        })
    ]
];
