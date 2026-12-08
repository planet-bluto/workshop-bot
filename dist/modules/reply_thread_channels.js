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
exports.handleMessage = handleMessage;
const discord_js_1 = require("discord.js");
const luxon_1 = require("luxon");
const client_1 = require("./client");
const reply_thread_channels = new Set();
client_1.client.on(discord_js_1.Events.ClientReady, () => __awaiter(void 0, void 0, void 0, function* () {
    const reply_thread_channels_ids = process.env.REPLY_THREAD_CHANNELS.split(",");
    for (const reply_thread_channels_id of reply_thread_channels_ids) {
        const channel = yield client_1.client.channels.fetch(reply_thread_channels_id);
        if (channel == undefined || !channel.isTextBased()) {
            continue;
        }
        reply_thread_channels.add(channel);
        const collector = channel.createMessageCollector();
        collector.on("collect", handleMessage);
    }
}));
function handleMessage(message) {
    return __awaiter(this, void 0, void 0, function* () {
        if (message.author.id == client_1.client.user.id) {
            return;
        }
        let proms = [];
        if (!message.hasThread) {
            proms.push(message.startThread({
                name: `@${message.author.username} - ${message.cleanContent.length == 0 ? `${message.cleanContent.split("\n")[0].slice(0, 30)} - ` : ''}${luxon_1.DateTime.fromMillis(message.createdTimestamp).toLocaleString(luxon_1.DateTime.DATE_MED)}`
            }));
        }
        proms.push(message.react("🔥"), message.react(process.env.BLUE_FIRE_EMOJI_ID));
        yield Promise.all(proms);
    });
}
