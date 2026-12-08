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
const discord_js_selfbot_v13_1 = require("discord.js-selfbot-v13");
const auth_1 = require("@twurple/auth");
const api_1 = require("@twurple/api");
const eventsub_http_1 = require("@twurple/eventsub-http");
const client_1 = require("./client");
const express_1 = require("./express");
const wait_1 = require("./wait");
const authProvider = new auth_1.AppTokenAuthProvider(process.env["TWITCH_CLIENT_ID"], process.env["TWITCH_CLIENT_SECRET"]);
const apiClient = new api_1.ApiClient({ authProvider });
const twitchListener = new eventsub_http_1.EventSubMiddleware({
    apiClient,
    hostName: process.env["HOSTNAME"],
    pathPrefix: '/twitch',
    secret: process.env["SECRET"],
});
// print("authProvider: ", authProvider)
// print("apiClient: ", apiClient)
// print("twitchListener: ", twitchListener)
// twitchListener.onUserSocketConnect(console.log.bind(null, "twitchListener.onUserSocketConnect: "))
// twitchListener.onSubscriptionCreateFailure(console.log.bind(null, "twitchListener.onSubscriptionCreateFailure: "))
// twitchListener.onSubscriptionCreateSuccess(console.log.bind(null, "twitchListener.onSubscriptionCreateSuccess: "))
// twitchListener.start()
twitchListener.apply(express_1.app);
express_1.ExpressEvents.on("middlewareSetup", () => {
    twitchListener.markAsReady();
});
let channel;
const GO_LIVE_MESSAGES = [
    "NOW LIVE!!",
    "ON THE AIR!!",
    "THEY'RE LIVE!!",
    "STREAMING NOW!!",
    "NEW STREAM!!",
    "LIVE ON %%PLATFORM%%!!",
    "WATCH NOW!!",
    "LIVE STREAM!!",
    "LIVE ON AIR!!",
    "TUNE IN!!",
    "GOING LIVE!!"
];
const TWITCH_EMOJI = "<:twitch:1329250863692124160>";
const YOUTUBE_EMOJI = "<:youtube:1397664187160854678>";
let LISTENERS = {};
let DiscordTwitchConnections = {};
function setupStreamListeners() {
    return __awaiter(this, arguments, void 0, function* (timestamp = Date.now()) {
        print("Starting...");
        return new Promise((res, rej) => {
            const user_client = new discord_js_selfbot_v13_1.Client();
            user_client.login(process.env["USER_TOKEN"]);
            user_client.once("ready", () => __awaiter(this, void 0, void 0, function* () {
                print("User Ready!...");
                let guild = yield user_client.guilds.fetch(process.env.GUILD_ID);
                let raw_members = yield guild.members.fetch();
                let members = raw_members.toJSON();
                let twitchConnections = [];
                yield members.awaitForEach((pending_member, index) => __awaiter(this, void 0, void 0, function* () {
                    var member = (pending_member.user == undefined) ? pending_member[1] : pending_member;
                    let profile = yield member.user.getProfile();
                    let theseTwitchConnections = profile.connected_accounts.filter(account => account.type == 'twitch');
                    if (theseTwitchConnections.length > 0) {
                        twitchConnections = twitchConnections.concat(theseTwitchConnections);
                        theseTwitchConnections.forEach(connection => {
                            DiscordTwitchConnections[connection.id] = member.id;
                            listenForStream(connection.id, timestamp);
                        });
                    }
                    print(`Getting Profiles: [${index + 1} / ${members.length}]: (${theseTwitchConnections.map(connection => connection.name).join(", ")})`);
                }));
                // print("Connections: ", twitchConnections)
                let listenerEntries = Object.values(LISTENERS);
                listenerEntries.filter(entry => entry.timestamp != timestamp).forEach(entry => {
                    twitchListener.removeListener();
                    delete LISTENERS[entry.key];
                });
                // print("Listener: ", LISTENERS)
                // twitchConnections.forEach(connection => {
                //   listenForStream(connection.id)
                // })
                user_client.destroy();
                setTimeout(setupStreamListeners, 600000);
                print("Setup all Listeners! Updating in 10 minutes!...");
                res();
            }));
        });
    });
}
const CURRENT_STREAMERS = new Set();
function addCurrentStreamer(member_id) {
    return __awaiter(this, void 0, void 0, function* () {
        CURRENT_STREAMERS.add(member_id);
        const guild = yield client_1.client.guilds.fetch(process.env.GUILD_ID);
        yield guild.members.addRole({
            user: member_id,
            role: process.env.LIVE_ROLE_ID
        });
    });
}
function removeCurrentStreamer(member_id) {
    return __awaiter(this, void 0, void 0, function* () {
        CURRENT_STREAMERS.delete(member_id);
        const guild = yield client_1.client.guilds.fetch(process.env.GUILD_ID);
        yield guild.members.removeRole({
            user: member_id,
            role: process.env.LIVE_ROLE_ID
        });
    });
}
const LISTENING_STREAMS = new Set();
function listenForStream(userId, timestamp) {
    return __awaiter(this, void 0, void 0, function* () {
        if (LISTENING_STREAMS.has(userId)) {
            return;
        }
        LISTENING_STREAMS.add(userId);
        let member_id = DiscordTwitchConnections[userId];
        let listenerEntries = Object.values(LISTENERS).filter(entry => entry.id == userId);
        if (listenerEntries.length == 0) {
            apiClient.streams.getStreamByUserId(userId).then(stream => {
                if (stream != null) {
                    sendStreamStartedMessage(member_id, {
                        header: stream.userName,
                        platform: "TWITCH",
                        url: `https://twitch.tv/${stream.userName}`,
                        desc: stream.title,
                        thumbnail: stream.getThumbnailUrl(1820, 1024),
                        footer: stream.gameName
                    });
                }
            });
        }
        else {
            listenerEntries.forEach(entry => {
                twitchListener.removeListener(entry.listener);
                delete LISTENERS[entry.key];
            });
        }
        let onlineListener = null;
        onlineListener = twitchListener.onStreamOnline(userId, (event) => __awaiter(this, void 0, void 0, function* () {
            print(`verifying stream... ${userId}|${event.broadcasterName}`);
            let guild = yield client_1.client.guilds.fetch(process.env["GUILD_ID"]);
            let member = yield guild.members.fetch(member_id);
            let stream = null;
            let firstTry = true;
            while (stream == null) {
                if (firstTry) {
                    stream = yield event.getStream();
                    firstTry = false;
                }
                else {
                    print("retrying to fetch stream...");
                    yield (0, wait_1.wait)(1000);
                    stream = yield apiClient.streams.getStreamByUserId(userId);
                }
            }
            sendStreamStartedMessage(member.id, {
                header: stream.userName,
                platform: "TWITCH",
                url: `https://twitch.tv/${stream.userName}`,
                desc: stream.title,
                thumbnail: stream.getThumbnailUrl(1820, 1024),
                footer: stream.gameName,
            });
        }));
        let offlineListener = null;
        offlineListener = twitchListener.onStreamOffline(userId, (event) => __awaiter(this, void 0, void 0, function* () {
            let member_id = DiscordTwitchConnections[userId];
            print(`verifying offline... ${userId}|${event.broadcasterName}`);
            if (CURRENT_STREAMERS.has(member_id)) {
                console.log(`${event.broadcasterName} (<@${member_id}>) is no longer streaming...💥`);
                removeCurrentStreamer(member_id);
            }
        }));
        // print("Listening... ==> ", onlineListener, offlineListener)
        LISTENERS[`${userId}_online_${timestamp}`] = { id: userId, listener: onlineListener, timestamp, key: `${userId}_online_${timestamp}` };
        LISTENERS[`${userId}_offline_${timestamp}`] = { id: userId, listener: offlineListener, timestamp, key: `${userId}_offline_${timestamp}` };
    });
}
client_1.client.on(discord_js_1.Events.ClientReady, () => __awaiter(void 0, void 0, void 0, function* () {
    setupStreamListeners();
    // setInterval(setupStreamListeners, 10000)
    // let guild = await client.guilds.fetch(process.env.GUILD_ID)
    // let memberz = await guild.members.fetch()
    // print("We've cached: ", memberz.map(member => (member.nickname || member.displayName)))
}));
client_1.client.on("presenceUpdate", (oldPresence, newPresence) => __awaiter(void 0, void 0, void 0, function* () {
    var _a;
    let guild = newPresence.guild;
    let member = newPresence.member;
    if (guild.id != process.env.GUILD_ID) {
        return;
    }
    let streamingActivity = (newPresence.activities || []).find(activity => activity.type == discord_js_1.ActivityType.Streaming);
    if (streamingActivity == null) {
        removeCurrentStreamer(member.id);
        return;
    }
    // print("streamingActivity: ", streamingActivity)
    // console.log(newPresence.activities)
    channel = (yield client_1.client.channels.fetch(process.env.LIVE_CHANNEL_ID));
    const isYouTube = streamingActivity.name == "YouTube" || (streamingActivity.url.startsWith("https://youtube.com/watch?v=") && !streamingActivity.url.includes("twitch.tv"));
    let twitchUsername = streamingActivity.url.split("/").pop();
    // sendStreamStartedMessage(member.id,
    //   isYouTube ? streamingActivity.url : twitchUsername,
    //   streamingActivity.details,
    //   streamingActivity.assets?.largeImageURL({ size: 1024 }),
    //   streamingActivity.state
    // )
    let youtubeChannelName = undefined;
    if (isYouTube) {
        youtubeChannelName = yield new Promise((res, rej) => {
            const user_client = new discord_js_selfbot_v13_1.Client();
            user_client.login(process.env["USER_TOKEN"]);
            user_client.once("ready", () => __awaiter(void 0, void 0, void 0, function* () {
                const user = yield user_client.users.fetch(member.id);
                const profile = yield user.getProfile();
                // print("profile.connected_accounts: ", profile.connected_accounts)
                const youtubes = profile.connected_accounts.filter(account => account.type == 'youtube');
                const firstYouTubeAccount = youtubes[0];
                // print("firstYouTubeAccount: ", firstYouTubeAccount)
                user_client.destroy();
                res(firstYouTubeAccount.name);
            }));
        });
    }
    sendStreamStartedMessage(member.id, {
        header: isYouTube ? (youtubeChannelName !== null && youtubeChannelName !== void 0 ? youtubeChannelName : member.user.username) : twitchUsername,
        platform: isYouTube ? "YOUTUBE" : "TWITCH",
        url: streamingActivity.url,
        desc: streamingActivity.details,
        thumbnail: (_a = streamingActivity.assets) === null || _a === void 0 ? void 0 : _a.largeImageURL({ size: 1024 }),
        footer: streamingActivity.state,
    });
}));
const PLATFORMS = {
    TWITCH: {
        name: "Twitch",
        emoji: TWITCH_EMOJI,
        color: 0x6441A4
    },
    YOUTUBE: {
        name: "YouTube",
        emoji: YOUTUBE_EMOJI,
        color: 0xff0000
    },
};
function sendStreamStartedMessage(memberId, payload) {
    return __awaiter(this, void 0, void 0, function* () {
        var _a;
        if (!CURRENT_STREAMERS.has(memberId)) {
            addCurrentStreamer(memberId);
            const platform = PLATFORMS[payload.platform];
            console.log(`${payload.header} (<@${memberId}>) is now streaming!`);
            channel = (yield client_1.client.channels.fetch(process.env["LIVE_CHANNEL_ID"]));
            return channel.send({ content: `# 🔴 ${GO_LIVE_MESSAGES.random().replace("%%PLATFORM%%", payload.platform)}`, embeds: [
                    {
                        title: `${platform.emoji} @${payload.header}`,
                        description: `<@${memberId}>: ${payload.desc}`,
                        url: payload.url,
                        image: {
                            url: (_a = payload.thumbnail) !== null && _a !== void 0 ? _a : "https://files.planet-bluto.net/placeholder.png",
                        },
                        color: platform.color,
                        footer: {
                            text: payload.footer
                        }
                    }
                ] });
        }
        else {
            return null;
        }
    });
}
