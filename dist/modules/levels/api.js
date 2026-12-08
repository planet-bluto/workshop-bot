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
exports.setEXPDefaults = exports.REACT_EXP_TYPE_PREFIX = exports.COWORK_EXP_TYPE = exports.LevelEvents = void 0;
exports.getLevelCacheFromMemberID = getLevelCacheFromMemberID;
exports.setEXP = setEXP;
exports.updateClockedInStatus = updateClockedInStatus;
exports.getEXPSync = getEXPSync;
exports.getEXP = getEXP;
exports.calcLevel = calcLevel;
exports.calcEXPinLevel = calcEXPinLevel;
exports.calcLevelProgress = calcLevelProgress;
exports.getLeaderboard = getLeaderboard;
exports.levelingCheck = levelingCheck;
const taskManager_1 = __importDefault(require("../../lib/taskManager"));
const calc_1 = require("../work_logging/calc");
const db_1 = require("../work_logging/db");
const levelsDB = __importStar(require("./db"));
const rates_1 = __importDefault(require("./rates"));
const eventemitter3_1 = __importDefault(require("eventemitter3"));
const timerange_1 = require("../timerange");
const taskManager = new taskManager_1.default();
exports.LevelEvents = new eventemitter3_1.default;
function getLevelCacheFromMemberID(member_id) {
    // const this_db = levelsDB.cache
    let idx = levelsDB.cache.data.findIndex(entry => entry.member_id == member_id);
    if (idx == -1) {
        idx = levelsDB.cache.data.length;
        levelsDB.cache.data.push(Object.assign({ member_id }, {
            exp: {},
            clocked_in: levelsDB.cache.coworking_members.includes(member_id)
        }));
    }
    return { idx, cache: levelsDB.cache[idx] };
}
exports.COWORK_EXP_TYPE = "COWORKING";
exports.REACT_EXP_TYPE_PREFIX = "POST_";
const setEXPDefaults = () => ({
    timeRange: (0, timerange_1.ALL_TIME)(),
    duringInit: false
});
exports.setEXPDefaults = setEXPDefaults;
function setEXP(member_id, type, exp, options) {
    taskManager.add(() => __awaiter(this, void 0, void 0, function* () {
        const { duringInit, timeRange } = Object.assign((0, exports.setEXPDefaults)(), options);
        const { idx } = getLevelCacheFromMemberID(member_id);
        let prevEXP = yield getEXP(member_id);
        if (!duringInit) {
            prevEXP = yield getEXP(member_id);
        }
        if (exp == 0) {
            delete levelsDB.cache.data[idx].exp[type];
        }
        else {
            levelsDB.cache.data[idx].exp[type] = { exp, timeRange };
        }
        let newEXP = 0.0;
        if (!duringInit) {
            newEXP = yield getEXP(member_id);
        }
        if (!duringInit) {
            levelingCheck(member_id, prevEXP, newEXP);
        }
    }));
}
function updateClockedInStatus(member_id, clocked_in) {
    const { idx } = getLevelCacheFromMemberID(member_id);
    levelsDB.cache.data[idx].clocked_in = clocked_in;
    if (clocked_in) {
        levelsDB.cache.coworking_members.push(member_id);
    }
    else {
        levelsDB.cache.coworking_members = levelsDB.cache.coworking_members.filter(mem_id => mem_id != member_id);
    }
}
const getEXPDefaults = () => ({
    atTimestamp: Date.now(),
    range: (0, timerange_1.ALL_TIME)()
});
function getEXPSync(worklog_db, member_id, options = {}) {
    const { atTimestamp, range } = Object.assign(getEXPDefaults(), options);
    const { idx } = getLevelCacheFromMemberID(member_id);
    const EXP_ENTRIES = levelsDB.cache.data[idx].exp;
    let totalEXP = Object.values(EXP_ENTRIES)
        .filter(entry => (0, timerange_1.rangeIntercept)(entry.timeRange, range).inRange)
        .reduce((prev, curr) => prev + (curr.exp * (0, timerange_1.rangeIntercept)(curr.timeRange, range).innerDelta), 0);
    if (levelsDB.cache.data[idx].clocked_in) {
        const latestClockIn = (0, calc_1.getLatestEntrySync)(worklog_db, member_id, true);
        if (latestClockIn == undefined) {
            return totalEXP;
        }
        const currentSessionIntercept = (0, timerange_1.rangeIntercept)([latestClockIn.timestamp, atTimestamp], range);
        const timeSinceMS = (atTimestamp - latestClockIn.timestamp);
        totalEXP += ((timeSinceMS * rates_1.default.COWORK_PER_MS) * currentSessionIntercept.innerDelta);
    }
    return totalEXP;
}
function getEXP(member_id_1) {
    return __awaiter(this, arguments, void 0, function* (member_id, options = {}) {
        const db = yield (0, db_1.WorklogDB)();
        return getEXPSync(db, member_id, options);
    });
}
function calcLevel(exp) {
    return Math.floor(Math.sqrt(exp / rates_1.default.LEVEL_SCALE_FACTOR));
}
function calcEXPinLevel(lvl) {
    return Math.ceil(Math.pow(lvl, 2) * rates_1.default.LEVEL_SCALE_FACTOR);
}
function calcLevelProgress(exp) {
    const nextLevel = (Math.floor(Math.sqrt(exp / rates_1.default.LEVEL_SCALE_FACTOR))) + 1;
    return (exp / calcEXPinLevel(nextLevel));
}
function getLeaderboard() {
    return __awaiter(this, arguments, void 0, function* (options = {}) {
        const db = yield (0, db_1.WorklogDB)();
        return levelsDB.cache.data.map(entry => ({
            member_id: entry.member_id,
            exp: getEXPSync(db, entry.member_id, options),
            clocked_in: entry.clocked_in
        })).sort((entryA, entryB) => entryB.exp - entryA.exp).map(entry => (Object.assign({}, entry)));
    });
}
let firedLevelEvents = [];
function levelingCheck(member_id, prevEXP, newEXP) {
    const prevLVL = calcLevel(prevEXP);
    const newLVL = calcLevel(newEXP);
    if (!levelsDB.cache.initialized) {
        return;
    }
    const LevelUpID = `up_${member_id}_${newLVL}`;
    // const LevelDownID = `down_${member_id}_${newLVL}`
    if (newLVL > prevLVL && !firedLevelEvents.includes(LevelUpID)) {
        exports.LevelEvents.emit("level_up", member_id, newLVL);
        firedLevelEvents.push(LevelUpID);
    }
    // if (newLVL < prevLVL && !firedLevelEvents.includes(LevelDownID)) { LevelEvents.emit("level_down", member_id, newLVL, prevEXP) }
}
