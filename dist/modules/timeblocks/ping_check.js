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
const node_schedule_1 = __importDefault(require("node-schedule"));
const discord_js_1 = require("discord.js");
const luxon_1 = require("luxon");
const modulo_1 = require("../../lib/modulo");
const client_1 = require("../client");
const role_upkeep_1 = require("../role_upkeep");
const base_1 = require("./base");
const rule = new node_schedule_1.default.RecurrenceRule();
rule.minute = 0;
rule.tz = 'Etc/UTC';
node_schedule_1.default.scheduleJob(rule, hourlyPingCheck);
client_1.client.on(discord_js_1.Events.MessageCreate, (msg) => __awaiter(void 0, void 0, void 0, function* () {
    if (msg.author.id == "334039742205132800" && msg.content.startsWith("!pingchecktest")) {
        hourlyPingCheck();
    }
}));
function hourlyPingCheck() {
    return __awaiter(this, void 0, void 0, function* () {
        var _a, _b, _c, _d, _e, _f;
        const currentDate = luxon_1.DateTime.now().minus(luxon_1.Duration.fromObject({ hour: base_1.UTC_START_HOUR })).toJSDate();
        const prev_currentDate = luxon_1.DateTime.now().minus(luxon_1.Duration.fromObject({ hour: 4 + base_1.UTC_START_HOUR })).toJSDate();
        print("prev_currentDate.toString(): ", prev_currentDate.toString());
        const utc_hours = currentDate.getUTCHours();
        const prev_utc_hours = prev_currentDate.getUTCHours();
        // const utc_hours_offset = modulo(utc_hours - UTC_START_HOUR, 24)
        // const utc_prev_hours_offset = modulo(prev_utc_hours - UTC_START_HOUR, 24)
        const utc_day = currentDate.getUTCDay();
        const prev_utc_day = prev_currentDate.getUTCDay();
        const utc_day_offset = (0, modulo_1.modulo)((utc_day - 1), 7);
        const utc_prev_day_offset = (0, modulo_1.modulo)((prev_utc_day - 1), 7);
        print("prev_utc_hours: ", prev_utc_hours);
        // print("utc_prev_hours_offset: ", utc_prev_hours_offset)
        // Only every 4th hour
        if (utc_hours % base_1.TIMEBLOCK_HOUR_LENGTH != 0) {
            return;
        }
        const timeblock_idx = Math.floor(utc_hours / base_1.TIMEBLOCK_HOUR_LENGTH);
        const prev_timeblock_idx = Math.floor(prev_utc_hours / base_1.TIMEBLOCK_HOUR_LENGTH);
        print("timeblock_idx: ", timeblock_idx);
        print("prev_timeblock_idx: ", prev_timeblock_idx);
        const day = base_1.WEEKDAYS[utc_day_offset];
        const prev_day = base_1.WEEKDAYS[utc_prev_day_offset];
        const timeblock = base_1.TIMEBLOCKS[timeblock_idx];
        const prev_timeblock = base_1.TIMEBLOCKS[prev_timeblock_idx];
        const timeblockId = `${day}_${timeblock}`;
        const prev_timeblockId = `${prev_day}_${prev_timeblock}`;
        print("timeblockId: ", timeblockId);
        print("prev_timeblockId: ", prev_timeblockId);
        const db = yield (0, role_upkeep_1.RoleMapDB)("timeblock");
        const pending_roleId = db.data[timeblockId];
        const prev_pending_roleId = db.data[prev_timeblockId];
        if (pending_roleId == undefined && prev_timeblockId == undefined) {
            print(`Would fire ping for ${timeblockId}, but no roles found`);
            return;
        }
        const coworkingChannel = (yield client_1.client.channels.fetch(process.env.COWORKING_VOICE_ID));
        if (coworkingChannel == undefined) {
            print(`Would fire ping for ${timeblockId}, but voice channel not found`);
            return;
        }
        const pending_role = coworkingChannel.guild.roles.cache.get(pending_roleId);
        print("pending_role: ", pending_role);
        const prev_pending_role = coworkingChannel.guild.roles.cache.get(prev_pending_roleId);
        print("prev_pending_role: ", pending_role);
        const currentValid = ((_b = (_a = pending_role === null || pending_role === void 0 ? void 0 : pending_role.members) === null || _a === void 0 ? void 0 : _a.size) !== null && _b !== void 0 ? _b : 0) > 0;
        const prevValid = (((_d = (_c = prev_pending_role === null || prev_pending_role === void 0 ? void 0 : prev_pending_role.members) === null || _c === void 0 ? void 0 : _c.size) !== null && _d !== void 0 ? _d : 0) > 0 && ((_f = (_e = coworkingChannel === null || coworkingChannel === void 0 ? void 0 : coworkingChannel.members) === null || _e === void 0 ? void 0 : _e.size) !== null && _f !== void 0 ? _f : 0) > 0);
        if (!prevValid && !currentValid) {
            print(`Would fire ping for ${timeblockId}, but roles are empty or non-existent`);
            return;
        }
        const lines = [
            `# :briefcase:  <@&${pending_roleId}> START!`,
            `**Time to start Co-Working!**`,
            `-# \\> *Feeling motivated to work?*`,
            `-# \\> *Had something you need to finish up?* `,
            `-# \\> *Up to just hangout around the coworking crowd?*`,
            ``,
            `-# :bangbang: **If so, please consider joining your fellow coworkers to motivate you to get it done in this 4 hour session!**`,
        ];
        const prev_lines = [
            ``,
            `### :alarm_clock: <@&${prev_pending_roleId}> has concluded! Thank you for taking part!`,
            `-# \\> Feel free to share what you worked on in <#${process.env.WIPS_CHANNEL_ID}> and <#${process.env.SHOWCASE_CHANNEL_ID}>`,
            `-# \\> **Remember, breaks are important!** -but feel free to stick around and keep working if you've got it in you!`,
            `-# \\> -and **stay hydrated!** :cup_with_straw: `,
        ];
        yield coworkingChannel.send([
            ...(currentValid ? lines : []),
            ...(prevValid ? prev_lines : [])
        ].join("\n"));
    });
}
