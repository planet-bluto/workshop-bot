"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getTimeblockInfo = exports.secTimestamp = exports.UTC_START_HOUR = exports.TIMEBLOCK_DURATION = exports.TIMEBLOCK_HOUR_LENGTH = exports.TIMEBLOCKS = exports.WEEKDAYS = void 0;
// import { ButtonInteraction, ButtonStyle, ChatInputCommandInteraction, ComponentType, Events, GuildMember, GuildMemberRoleManager, MessageFlags, PermissionFlagsBits, PermissionsBitField, Role, SlashCommandBuilder, VoiceChannel } from "discord.js"
// import { CommandEntry } from "./interactions"
const luxon_1 = require("luxon");
// import { client } from "./client"
// import schedule from "node-schedule"
// import path from "path"
exports.WEEKDAYS = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"];
exports.TIMEBLOCKS = ["A", "B", "C", "D", "E", "F"];
exports.TIMEBLOCK_HOUR_LENGTH = 24 / exports.TIMEBLOCKS.length;
exports.TIMEBLOCK_DURATION = (86400000 / exports.TIMEBLOCKS.length);
exports.UTC_START_HOUR = 5;
const secTimestamp = (ms_timestamp) => Math.round(ms_timestamp / 1000);
exports.secTimestamp = secTimestamp;
const getTimeblockInfo = (timeblock) => {
    const idx = exports.TIMEBLOCKS.indexOf(timeblock);
    const date = new Date();
    const utcArgs = [date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate(), exports.UTC_START_HOUR, 0, 0];
    const utc = luxon_1.DateTime.utc(...utcArgs);
    print("utcArgs: ", utcArgs, utc.toString());
    const utcTimestamp = (offset) => (utc.valueOf() + (exports.TIMEBLOCK_DURATION * offset));
    return {
        startTime: utcTimestamp(idx),
        endTime: utcTimestamp(idx + 1),
        startTimeSec: (0, exports.secTimestamp)(utcTimestamp(idx)),
        endTimeSec: (0, exports.secTimestamp)(utcTimestamp(idx + 1))
    };
};
exports.getTimeblockInfo = getTimeblockInfo;
