"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || function (mod) {
    if (mod && mod.__esModule) return mod;
    var result = {};
    if (mod != null) for (var k in mod) if (k !== "default" && Object.prototype.hasOwnProperty.call(mod, k)) __createBinding(result, mod, k);
    __setModuleDefault(result, mod);
    return result;
};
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
const calc_1 = require("../work_logging/calc");
const db_1 = require("../work_logging/db");
const client_1 = require("../client");
const levelsDB = __importStar(require("./db"));
const api_1 = require("./api");
const rates_1 = __importDefault(require("./rates"));
const db_2 = require("../reacts/db");
function level_upkeep() {
    return __awaiter(this, void 0, void 0, function* () {
        // ...Scan worklog & reacts and add/set exp in cache
        const [worklog_db, post_db] = yield Promise.all([(0, db_1.WorklogDB)(), (0, db_2.ShowcasePostDB)()]);
        // const post_db = await ShowcasePostDB()
        const currently_coworking_members = (yield Promise.all(process.env.COWORKING_VOICE_CHANNELS.split(",").map(chl_id => client_1.client.channels.fetch(chl_id)))).map(chl => chl.members.toJSON()).flat().map(member => member.id);
        levelsDB.cache.coworking_members = currently_coworking_members;
        for (const member_id of Object.keys(worklog_db.data)) {
            const workTime = (0, calc_1.getWorkTimeSync)(worklog_db, member_id, 0.0, Infinity);
            for (const session of workTime.sessions) {
                (0, api_1.setEXP)(member_id, `${api_1.COWORK_EXP_TYPE}_${session.range[0]}_${session.range[1]}`, session.exp, {
                    duringInit: true,
                    timeRange: session.range
                });
            }
            (0, api_1.updateClockedInStatus)(member_id, currently_coworking_members.includes(member_id));
        }
        for (const entry of post_db.data) {
            (0, api_1.setEXP)(entry.author_id, `${api_1.REACT_EXP_TYPE_PREFIX}${entry.post_id}`, (entry.reacts * rates_1.default.PER_REACT) * (entry.for_post_day ? 2 : 1), { duringInit: true, timeRange: [entry.post_timestamp, entry.post_timestamp] });
        }
        setInterval(coworkingLevelingCheck, 1000);
        print("levelsDB.cache.data: ", levelsDB.cache.data);
        levelsDB.cache.initialized = true;
    });
}
let coworkingLevelingCheckTimestamp = null;
function coworkingLevelingCheck() {
    return __awaiter(this, void 0, void 0, function* () {
        for (const coworking_member_id of levelsDB.cache.coworking_members) {
            if (coworkingLevelingCheckTimestamp == null) {
                continue;
            }
            const prevEXP = yield (0, api_1.getEXP)(coworking_member_id, { atTimestamp: coworkingLevelingCheckTimestamp });
            const newEXP = yield (0, api_1.getEXP)(coworking_member_id);
            // print("newEXP: ", newEXP)
            (0, api_1.levelingCheck)(coworking_member_id, prevEXP, newEXP);
        }
        coworkingLevelingCheckTimestamp = Date.now();
    });
}
client_1.client.on(discord_js_1.Events.ClientReady, level_upkeep);
