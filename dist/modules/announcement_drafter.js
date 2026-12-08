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
exports.publishCommand = exports.previewCommand = void 0;
const discord_js_1 = require("discord.js");
const client_1 = require("./client");
const luxon_1 = require("luxon");
const CMD_NAME = "draft_announcement";
const PREVIEW_AUTO_DELETE_TIMEOUT_SECS = 15;
exports.default = [
    CMD_NAME,
    [
        new discord_js_1.SlashCommandBuilder()
            .setName(CMD_NAME)
            .setDescription("Starts an announcement draft! (Admin Only)")
            .setDefaultMemberPermissions(discord_js_1.PermissionFlagsBits.Administrator)
            .setContexts(discord_js_1.InteractionContextType.Guild),
        (interaction) => __awaiter(void 0, void 0, void 0, function* () {
            let deferred = false;
            const reply = (content) => (deferred ? interaction.editReply({
                content,
            }) : interaction.reply({
                content,
                flags: discord_js_1.MessageFlags.Ephemeral
            }));
            const isMod = interaction.member.permissions.has(discord_js_1.PermissionFlagsBits.Administrator);
            if (!isMod) {
                yield reply("**You must be an administrator to execute this command!**");
                return;
            }
            if (interaction.channelId != process.env.ANNOUNECMENT_DRAFT_CHANNEL_ID) {
                yield reply(`**You have to use this in <#${process.env.ANNOUNECMENT_DRAFT_CHANNEL_ID}>!**`);
                return;
            }
            yield interaction.deferReply();
            deferred = true;
            // const msg = await interaction.fetchReply("@original")
            const threadChannel = (yield interaction.channel.threads.create({
                name: `Announcement Draft - ${luxon_1.DateTime.now().toFormat("DD")}`,
                invitable: false
            }));
            yield threadChannel.members.add(interaction.user.id);
            // const threadChannel = await msg.startThread({
            //   name: `Announcement Draft - ${DateTime.now().toFormat("DD")}`,
            // })
            // const collector = threadChannel.createMessageCollector()
            // collector.on("collect", monitorForCommands)
            yield reply("### ✅ Draft thread started!\n-# Type all the messages of your announcement in here, **remember to mention all the roles you want pinged for the announcement within your messages!!**");
        })
    ]
];
function innerThreadCommand(cmd_name, cmd_desc, func) {
    let baseSlashCommand = new discord_js_1.SlashCommandBuilder()
        .setName(cmd_name)
        .setDescription(cmd_desc)
        .setDefaultMemberPermissions(discord_js_1.PermissionFlagsBits.Administrator)
        .setContexts(discord_js_1.InteractionContextType.Guild);
    if (cmd_name == "publish_announcement") {
        baseSlashCommand.addChannelOption(new discord_js_1.SlashCommandChannelOption()
            .setName("target_channel")
            .setRequired(false)
            .setDescription("Channel to actually publish draft to, defaults to main announcements channel")
            .addChannelTypes(discord_js_1.ChannelType.AnnouncementThread, discord_js_1.ChannelType.GuildText, discord_js_1.ChannelType.GuildAnnouncement, discord_js_1.ChannelType.PrivateThread, discord_js_1.ChannelType.PublicThread, discord_js_1.ChannelType.GuildForum, discord_js_1.ChannelType.GuildStageVoice));
    }
    return [
        cmd_name,
        [
            baseSlashCommand,
            (interaction) => __awaiter(this, void 0, void 0, function* () {
                let deferred = false;
                const reply = (content) => (deferred ? interaction.editReply({
                    content,
                }) : interaction.reply({
                    content,
                    flags: discord_js_1.MessageFlags.Ephemeral
                }));
                if (interaction.channel.parentId != process.env.ANNOUNECMENT_DRAFT_CHANNEL_ID) {
                    yield reply(`**You have to use this in an announcement draft thread inside of <#${process.env.ANNOUNECMENT_DRAFT_CHANNEL_ID}>!**`);
                    return;
                }
                yield interaction.deferReply();
                deferred = true;
                yield func(interaction, reply);
            })
        ]
    ];
}
// let AWAITING_CHANNELS = new Set<string>()
let SYSTEM_MESSAGES = new Map();
function deletePreviewMessages(channelId) {
    return __awaiter(this, void 0, void 0, function* () {
        var _a;
        if (!SYSTEM_MESSAGES.has(channelId)) {
            return;
        }
        const channel = (yield client_1.client.channels.fetch(channelId));
        for (const messageId of ((_a = SYSTEM_MESSAGES.get(channelId)) !== null && _a !== void 0 ? _a : [])) {
            const message = yield channel.messages.fetch(messageId);
            untrackSysMessage(channelId, messageId);
            if (message == undefined) {
                continue;
            }
            yield message.delete();
        }
    });
}
function trackSysMessage(chlId, ...msgIds) {
    if (!SYSTEM_MESSAGES.has(chlId)) {
        SYSTEM_MESSAGES.set(chlId, []);
    }
    SYSTEM_MESSAGES.get(chlId).push(...msgIds);
}
function untrackSysMessage(chlId, ...msgId) {
    var _a;
    if (!SYSTEM_MESSAGES.has(chlId)) {
        return;
    }
    SYSTEM_MESSAGES.set(chlId, ((_a = SYSTEM_MESSAGES.get(chlId)) !== null && _a !== void 0 ? _a : []).filter(this_msgId => msgId.includes(this_msgId)));
    if (SYSTEM_MESSAGES.get(chlId).length == 0) {
        SYSTEM_MESSAGES.delete(chlId);
    }
}
exports.previewCommand = innerThreadCommand("preview_announcement", "Preview draft inside thread before publishing", (interaction, reply) => __awaiter(void 0, void 0, void 0, function* () {
    // trackSysMessage(interaction.channelId, interaction.id)
    const header_message = yield interaction.editReply(`\`\`\`py\n# Here's a preview of what the announcement would look like forwarded:\n\`\`\``);
    trackSysMessage(interaction.channelId, header_message.id);
    const messages = yield forwardDraftsToAnnouncements(interaction.channelId, interaction.channelId);
    trackSysMessage(interaction.channelId, ...messages.map(msg => msg.id));
    const footer_message = yield interaction.channel.send(`\`\`\`py\n# Preview End.\n\`\`\`\n -# Deleting <t:${Math.round(Date.now() / 1000) + PREVIEW_AUTO_DELETE_TIMEOUT_SECS}:R>...`);
    trackSysMessage(interaction.channelId, footer_message.id);
    // SYSTEM_MESSAGES.set(message.channelId, [])
    // message, header_message, ...messages, footer_message
    // AWAITING_CHANNELS.delete(message.channelId)
    setTimeout(() => { deletePreviewMessages(interaction.channelId); }, 1000 * PREVIEW_AUTO_DELETE_TIMEOUT_SECS);
}));
exports.publishCommand = innerThreadCommand("publish_announcement", "Publish announcement to announcements OR specified channel", (interaction) => __awaiter(void 0, void 0, void 0, function* () {
    var _a;
    const targetChannel = interaction.options.getChannel("target_channel", false);
    print("targetChannel: ", targetChannel);
    const TARGET_CHANNEL_ID = ((_a = targetChannel === null || targetChannel === void 0 ? void 0 : targetChannel.id) !== null && _a !== void 0 ? _a : process.env.ANNOUNCEMENT_CHANNEL_ID);
    const prevReply = yield interaction.fetchReply();
    trackSysMessage(interaction.channelId, prevReply.id);
    const sentMessages = yield forwardDraftsToAnnouncements(interaction.channelId, TARGET_CHANNEL_ID);
    if (sentMessages.length == 0) {
        return;
    }
    yield interaction.editReply(`-# <@${interaction.user.id}>\n# ✅ Announcement Sent!\n-# See here: ${sentMessages[0].url}`);
    untrackSysMessage(interaction.channelId, prevReply.id);
}));
function forwardDraftsToAnnouncements(reading_draft_thread_id_1) {
    return __awaiter(this, arguments, void 0, function* (reading_draft_thread_id, target_channel = process.env.ANNOUNCEMENT_CHANNEL_ID) {
        print("Draft finished, forwarding ...");
        const pendingMessagePayloads = [];
        const draft_thread = (yield client_1.client.channels.fetch(reading_draft_thread_id));
        const messages = (yield draft_thread.messages.fetch({
            limit: 100
        })).toJSON().filter(msg => { var _a; return !((_a = SYSTEM_MESSAGES.get(reading_draft_thread_id)) !== null && _a !== void 0 ? _a : []).includes(msg.id); }).reverse();
        // Should be the OP message, none of that...
        messages.shift();
        print("messages: ", messages);
        // if (true) { return [] }
        for (const message of messages) {
            // let message: Message
            // try {
            //   message = await cached_message.fetch(true)
            // } catch(err) {
            //   continue
            // }
            pendingMessagePayloads.push({
                content: message.content,
                files: message.attachments.toJSON(),
                poll: (message.poll == undefined ? undefined : {
                    allowMultiselect: message.poll.allowMultiselect,
                    answers: message.poll.answers.toJSON().map(answer => ({ emoji: answer.emoji.toString(), text: answer.text })),
                    duration: Math.round((message.poll.expiresAt.valueOf() - Date.now()) / 3600000),
                    layoutType: message.poll.layoutType,
                    question: message.poll.question
                }),
                embeds: (message.author.bot ? message.embeds : [])
            });
        }
        const announcementsChannel = (yield client_1.client.channels.fetch(target_channel));
        let sentMessages = [];
        for (const messagePayload of pendingMessagePayloads) {
            print("Sending message to announcements...", messagePayload);
            const msg = yield announcementsChannel.send(messagePayload);
            sentMessages.push(msg);
        }
        print(`Announcement draft published to announcement channel!`);
        return sentMessages;
    });
}
