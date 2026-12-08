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
const taskManager_1 = __importDefault(require("../../lib/taskManager"));
const client_1 = require("../client");
const api_1 = require("../levels/api");
const updates_1 = require("./updates");
const api_2 = require("./api");
const db_1 = require("./db");
const taskManager = new taskManager_1.default();
client_1.client.on(discord_js_1.Events.ClientReady, () => __awaiter(void 0, void 0, void 0, function* () {
    let proms = [];
    for (const channelId of api_2.MONITORING_CHANNELS) {
        // print("channelId: ", channelId)
        const channel = (yield client_1.client.channels.fetch(channelId));
        // print("channel: ", channel)
        if ((channel === null || channel === void 0 ? void 0 : channel.messages) != undefined) {
            proms.push(channel.messages.fetch({ limit: 50 }));
        }
        else {
            const { threads } = yield channel.threads.fetch();
            for (const [_threadId, thread] of threads) {
                proms.push(thread.fetchStarterMessage());
            }
        }
    }
    const _results = yield Promise.all(proms);
    // Future ref, do a message command for people to start a thread and reply 💀💀💀
    // for (const result of results) {
    //   if (result instanceof Message) { continue } // Skip because it's a forum start message and don't need it
    //   for (const [_msgId, msg] of result) {
    //     if (!process.env.REPLY_THREAD_CHANNELS.split(",").includes(msg.channelId)) { continue }
    //     await handleMessage(msg)
    //   }
    // }
}));
client_1.client.on(discord_js_1.Events.MessageReactionAdd, (reaction) => {
    taskManager.add(updates_1.msgReactsUpdate.bind(null, reaction.message));
});
client_1.client.on(discord_js_1.Events.MessageReactionRemove, (reaction) => {
    taskManager.add(updates_1.msgReactsUpdate.bind(null, reaction.message));
});
client_1.client.on(discord_js_1.Events.MessageReactionRemoveAll, (message) => {
    taskManager.add(updates_1.msgReactsUpdate.bind(null, message));
});
client_1.client.on(discord_js_1.Events.MessageReactionRemoveEmoji, (reaction) => {
    taskManager.add(updates_1.msgReactsUpdate.bind(null, reaction.message));
});
function handleMessageDelete(authorId, msgId) {
    return __awaiter(this, void 0, void 0, function* () {
        const db = yield (0, db_1.ShowcasePostDB)();
        (0, api_1.setEXP)(authorId, `${api_1.REACT_EXP_TYPE_PREFIX}${msgId}`, 0);
        yield (0, api_2.unhighlightMessage)(db, msgId);
        db.data = db.data.filter(entry => entry.post_id != msgId);
        yield db.write();
    });
}
client_1.client.on(discord_js_1.Events.MessageDelete, (msg) => __awaiter(void 0, void 0, void 0, function* () {
    taskManager.add(handleMessageDelete.bind(null, msg.author.id, msg.id));
}));
client_1.client.on(discord_js_1.Events.MessageBulkDelete, (msgs) => __awaiter(void 0, void 0, void 0, function* () {
    for (const [msgId, msg] of msgs) {
        taskManager.add(handleMessageDelete.bind(null, msg.author.id, msgId));
    }
}));
