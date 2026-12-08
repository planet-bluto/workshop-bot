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
exports.MONITORING_CHANNELS = exports.HIGHLIGHT_THRESHOLD = void 0;
exports.getOrInitShowcasePost = getOrInitShowcasePost;
exports.highlightMessage = highlightMessage;
exports.forwardPost = forwardPost;
exports.doForwardFooter = doForwardFooter;
exports.unhighlightMessage = unhighlightMessage;
exports.getTotalReactCount = getTotalReactCount;
const client_1 = require("../client");
const db_1 = require("./db");
const colord_1 = require("colord");
exports.HIGHLIGHT_THRESHOLD = 10;
exports.MONITORING_CHANNELS = [
    process.env.SHOWCASE_CHANNEL_ID,
    process.env.WIPS_CHANNEL_ID,
    process.env.PROJECTS_CHANNEL_ID,
    process.env.POST_DAY_CHANNEL_ID
];
function getOrInitShowcasePost(db, msg) {
    return __awaiter(this, void 0, void 0, function* () {
        var _a, _b, _c, _d, _e;
        const idx = db.data.findIndex(entry => entry.post_id == msg.id);
        if (idx != -1) {
            return idx;
        }
        const futureIdx = db.data.length;
        const newEntry = {
            post_id: msg.id,
            post_timestamp: msg.createdTimestamp,
            author_id: msg.author.id,
            channel_id: msg.channelId,
            watched_channel_id: ((_b = (_a = msg.channel) === null || _a === void 0 ? void 0 : _a.parent) === null || _b === void 0 ? void 0 : _b.isThreadOnly()) ?
                msg.channel.parentId :
                msg.channelId,
            reply_thread_url: (_d = (_c = msg === null || msg === void 0 ? void 0 : msg.thread) === null || _c === void 0 ? void 0 : _c.url) !== null && _d !== void 0 ? _d : (_e = msg.channel) === null || _e === void 0 ? void 0 : _e.url,
            reacts: 0,
            forward_id: undefined,
            footer_id: undefined,
            for_post_day: (msg.channelId == process.env.POST_DAY_CHANNEL_ID)
        };
        db.data.push(newEntry);
        yield db.write();
        return futureIdx;
    });
}
function highlightMessage(db, idx) {
    return __awaiter(this, void 0, void 0, function* () {
        if (db.data[idx] == undefined) {
            return;
        }
        yield forwardPost(db, idx);
        yield doForwardFooter(db, idx);
    });
}
function forwardPost(db, idx) {
    return __awaiter(this, void 0, void 0, function* () {
        if (db.data[idx].forward_id != undefined) {
            return;
        }
        const msgChannel = (yield client_1.client.channels.fetch(db.data[idx].channel_id));
        const msg = yield msgChannel.messages.fetch(db.data[idx].post_id);
        const forwardMsg = yield msg.forward(process.env.HIGHLIGHTS_CHANNEL_ID);
        db.data[idx].forward_id = forwardMsg.id;
        yield db.write();
    });
}
function doForwardFooter(db, idx) {
    return __awaiter(this, void 0, void 0, function* () {
        var _a;
        if (db.data[idx].forward_id == undefined) {
            yield forwardPost(db, idx);
        }
        const highlightsChannel = (yield client_1.client.channels.fetch(process.env.HIGHLIGHTS_CHANNEL_ID));
        const forwardMsg = yield highlightsChannel.messages.fetch(db.data[idx].forward_id);
        const postChannel = (yield client_1.client.channels.fetch(db.data[idx].watched_channel_id));
        const ID_TO_LABEL = {
            [process.env.WIPS_CHANNEL_ID]: "WORK-IN-PROGRESS",
            [process.env.SHOWCASE_CHANNEL_ID]: "SHOWCASE",
            [process.env.PROJECTS_CHANNEL_ID]: "PROJECTS",
            [process.env.POST_DAY_CHANNEL_ID]: "POST-DAY",
        };
        // db.data[idx].thread_id
        // const post = await ((postChannel as TextChannel).messages ?? (postChannel as TextChannel).).fetch(db.data[idx].post_id)
        const updating = db.data[idx].footer_id != undefined;
        // const author = client.mem.fetch(db.data[idx].author_id)
        const guild = yield client_1.client.guilds.fetch(process.env.GUILD_ID);
        const authorMember = yield guild.members.fetch(db.data[idx].author_id);
        const COLOR_TIERS = ["#f4900c", "#0688fc", "#F200FF"];
        const tier = Math.min(Math.floor(db.data[idx].reacts / exports.HIGHLIGHT_THRESHOLD) - 1, COLOR_TIERS.length - 1);
        const tierProgress = (db.data[idx].reacts / exports.HIGHLIGHT_THRESHOLD) % 1.0;
        const currTierColor = (0, colord_1.colord)(COLOR_TIERS[tier]);
        const nextTierColor = (0, colord_1.colord)(COLOR_TIERS[tier + 1]);
        const mixedTierColor = currTierColor.mix(nextTierColor, tierProgress);
        const mixedTierColorNum = Number("0x" + mixedTierColor.toHex().replace("#", ""));
        const footerOptions = {
            embeds: [
                {
                    "description": `# <@${db.data[idx].author_id}>\n## **\`\`${db.data[idx].reacts}\`\`** -⠀🔥 Reacts${"!".repeat(tier + 1)}`,
                    "color": mixedTierColorNum,
                    "thumbnail": {
                        "url": ((_a = authorMember.avatarURL({ size: 256 })) !== null && _a !== void 0 ? _a : authorMember.user.avatarURL({ size: 256 }))
                    },
                    "fields": [
                        {
                            "name": "💬 Reply Thread",
                            "value": `${db.data[idx].reply_thread_url}`,
                            "inline": false
                        },
                        {
                            "name": " ",
                            "value": `[\`\`${ID_TO_LABEL[db.data[idx].watched_channel_id]}\`\`](${postChannel.url})`
                        }
                    ]
                }
                // {
                //   description: `# <@${db.data[idx].author_id}>: ${db.data[idx].reacts} UNIQUE REACTS${"!".repeat(tier+1)}`,
                //   color: mixedTierColorNum,
                //   thumbnail: {
                //     url: (authorMember.avatarURL({size: 256}) ?? authorMember.user.avatarURL({size: 256})),
                //     width: 256,
                //     height: 256
                //   }
                // }
            ]
        };
        if (!updating) {
            // const forwardMsg = await highlightsChannel.messages.fetch(db.data[idx].forward_id)
            const footerMsg = yield highlightsChannel.send(footerOptions);
            db.data[idx].footer_id = footerMsg.id;
            yield db.write();
        }
        else {
            const footerMsg = yield highlightsChannel.messages.fetch(db.data[idx].footer_id);
            yield footerMsg.edit(footerOptions);
        }
    });
}
function unhighlightMessage(db, msgId_or_idx) {
    return __awaiter(this, void 0, void 0, function* () {
        let idx = ((typeof (msgId_or_idx) == "number") ? msgId_or_idx : db.data.findIndex(entry => entry.post_id == msgId_or_idx));
        if (idx == -1) {
            return;
        }
        if (db.data[idx] == undefined) {
            return;
        }
        const props = [
            "forward_id",
            "footer_id"
        ];
        if (props.every(prop => db.data[idx][prop] == undefined)) {
            return;
        }
        const highlightsChannel = (yield client_1.client.channels.fetch(process.env.HIGHLIGHTS_CHANNEL_ID));
        for (const prop of props) {
            if (db.data[idx][prop] == undefined) {
                continue;
            }
            yield highlightsChannel.messages.delete(db.data[idx][prop]);
            db.data[idx][prop] = undefined;
        }
        yield db.write();
    });
}
function getTotalReactCount(member_id) {
    return __awaiter(this, void 0, void 0, function* () {
        const post_db = yield (0, db_1.ShowcasePostDB)();
        const member_posts = post_db.data.filter(entry => entry.author_id == member_id);
        const totalReactCount = member_posts.reduce((prev, curr) => prev + curr.reacts, 0);
        return totalReactCount;
    });
}
