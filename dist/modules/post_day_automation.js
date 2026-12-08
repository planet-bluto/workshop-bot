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
const luxon_1 = require("luxon");
const node_schedule_1 = __importDefault(require("node-schedule"));
const client_1 = require("./client");
const discord_js_1 = require("discord.js");
const MSG_TEMPLATE = {
    "content": "",
    "tts": false,
    "flags": 32768,
    "embeds": [],
    "components": [
        {
            "id": 921664642,
            "type": 12,
            "items": [
                {
                    "media": {
                        "url": "https://files.planet-bluto.net/monthly_post_day_header.png"
                    }
                }
            ]
        },
        {
            "id": 596859715,
            "type": 10,
            "content": "-# <@&1577772745704472636>\n# ‼️ POST-DAY HAS STARTED!!\n- Have you been working on anything big this month?\n- Have a whole bunch of portfolio pieces you want eyes on?\n- Just want to showoff something you've made recently?\n## Today's the day to post here and give eyes to others' in this 24 hour event!\n- This event is to *motivate people to showcase their work, get people to interact with each other in the same, have a monthly goal to aim for, and give eyes to other people in the community!*\n- **This channel has decently long slowmode! You may post multiple times a day if the slowmode allows you to do so!**\n\n-# ✨ And Remember, you get **Double Work Points** for the ``/worklog`` and ``/leaderboard`` Toolbox commands\n\n# You can always add or remove the ping role for this event at <id:customize>"
        }
    ],
    "actions": {}
};
const FRIDAY = 5;
function weekdayDistanceToWeekday(checking_weekday, base_weekday) {
    return (base_weekday - checking_weekday) + (checking_weekday > base_weekday ? 7 : 0);
}
function firstWeekdayOfMonth(month, weekday) {
    const firstDayOfMonth = luxon_1.DateTime.fromObject({
        month: month,
        day: 1
    });
    const dist = weekdayDistanceToWeekday(firstDayOfMonth.weekday, weekday);
    const result = firstDayOfMonth.plus({ days: dist });
    return result.day;
    // return (FRIDAY - weekday) + (weekday > FRIDAY ? 7 : 0)
}
const rule = new node_schedule_1.default.RecurrenceRule();
rule.minute = 0;
rule.hour = 17;
rule.tz = 'Etc/UTC';
node_schedule_1.default.scheduleJob(rule, main);
function firstFridayInfo() {
    const now = luxon_1.DateTime.now();
    const firstFridayOfMonth = firstWeekdayOfMonth(now.month, FRIDAY);
    // if (!(firstFridayOfMonth == now.day || (firstFridayOfMonth + 1) == now.day)) { return }
    const isValid = (firstFridayOfMonth == now.day || (firstFridayOfMonth + 1) == now.day);
    const isFriday = firstFridayOfMonth == now.day;
    return { firstFridayOfMonth, isValid, isFriday };
}
// console.log("firstFridayInfo(): ", firstFridayInfo())
// client.on(Events.ClientReady, main)
function main() {
    return __awaiter(this, void 0, void 0, function* () {
        console.log("firstFridayInfo(): ", firstFridayInfo());
        const { isValid, isFriday } = firstFridayInfo();
        if (!isValid) {
            return;
        }
        const postDayChannel = (yield client_1.client.channels.fetch(process.env.POST_DAY_CHANNEL_ID));
        const { guild } = postDayChannel;
        const scheduledEvent = yield guild.scheduledEvents.fetch(process.env.POST_DAY_EVENT_ID);
        print("postDayChannel: ", postDayChannel);
        print(`\n\n\nPost Day is ${isFriday ? 'starting!' : 'ending...'}\n\n\n`);
        yield postDayChannel.permissionOverwrites.set([Object.assign(Object.assign({ id: postDayChannel.guild.roles.everyone }, (isFriday && { allow: discord_js_1.PermissionFlagsBits.SendMessages })), (!isFriday && { deny: discord_js_1.PermissionFlagsBits.SendMessages }))], `Post Day ${isFriday ? 'Start!' : 'End...'}`);
        yield postDayChannel.send(isFriday ? MSG_TEMPLATE : "# ✨ Post Day has concluded, see you all next month!");
        yield scheduledEvent.setStatus(isFriday ? discord_js_1.GuildScheduledEventStatus.Active : discord_js_1.GuildScheduledEventStatus.Completed);
    });
}
