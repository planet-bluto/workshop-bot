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
const rates_1 = __importDefault(require("../levels/rates"));
const db_1 = require("./db");
const calc_1 = require("./calc");
const taskManager = new taskManager_1.default(true, false);
function handleClock(member_id, clock_in) {
    return __awaiter(this, void 0, void 0, function* () {
        return taskManager.add(() => __awaiter(this, void 0, void 0, function* () {
            const db = yield (0, db_1.WorklogDB)();
            if (db.data[member_id] == undefined) {
                db.data[member_id] = [];
            }
            if (clock_in == false) {
                const clockIn = yield (0, calc_1.getLatestEntry)(member_id, true);
                const timeSinceMS = (Date.now() - clockIn.timestamp);
                (0, api_1.setEXP)(member_id, `${api_1.COWORK_EXP_TYPE}_${clockIn.timestamp}_${Date.now()}`, timeSinceMS * rates_1.default.COWORK_PER_MS, { timeRange: [
                        clockIn.timestamp,
                        Date.now()
                    ] });
            }
            db.data[member_id].push({
                type: "time_punch",
                timestamp: Date.now(),
                clock_in
            });
            yield Promise.all([
                (0, api_1.updateClockedInStatus)(member_id, clock_in),
                db.write()
            ]);
        }));
    });
}
// async function clockIn(member_id: string) { handleClock(member_id, true) }
// async function clockOut(member_id: string) { handleClock(member_id, false) }
client_1.client.on(discord_js_1.Events.VoiceStateUpdate, (oldState, newState) => __awaiter(void 0, void 0, void 0, function* () {
    const COWORKING_VOICE_CHANNELS = process.env.COWORKING_VOICE_CHANNELS.split(",");
    const joining = (newState != undefined && (oldState === null || oldState === void 0 ? void 0 : oldState.channelId) != (newState === null || newState === void 0 ? void 0 : newState.channelId) && COWORKING_VOICE_CHANNELS.includes(newState.channelId));
    const leaving = (oldState != undefined && (oldState === null || oldState === void 0 ? void 0 : oldState.channelId) != (newState === null || newState === void 0 ? void 0 : newState.channelId) && COWORKING_VOICE_CHANNELS.includes(oldState.channelId));
    if (leaving) {
        yield handleClock(oldState.member.id, false);
    }
    if (joining) {
        yield handleClock(newState.member.id, true);
    }
}));
