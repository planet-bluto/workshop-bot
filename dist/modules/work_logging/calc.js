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
exports.calcMyWeekDay = exports.calcEndOfDay = exports.calcStartOfDay = exports.timestampFromSuperOrdinal = exports.calcSuperOrdinal = void 0;
exports.getWorkTime = getWorkTime;
exports.getWorkTimeSync = getWorkTimeSync;
exports.getLatestEntrySync = getLatestEntrySync;
exports.getLatestEntry = getLatestEntry;
exports.getHeatMapData = getHeatMapData;
exports.getDayMap = getDayMap;
const db_1 = require("./db");
const luxon_1 = require("luxon");
const modulo_1 = require("../../lib/modulo");
const rates_1 = __importDefault(require("../levels/rates"));
const db_2 = require("../reacts/db");
// import { CELL_COUNT } from "./embed";
const HOUR = 3600000;
const MIN = 60000;
const SEC = 1000;
function getWorkTime(member_id_1) {
    return __awaiter(this, arguments, void 0, function* (member_id, startTimestamp = 0.0, endTimestamp = Infinity) {
        const db = yield (0, db_1.WorklogDB)();
        return getWorkTimeSync(db, member_id, startTimestamp, endTimestamp);
    });
}
function getWorkTimeSync(db, member_id, startTimestamp = 0.0, endTimestamp = Infinity) {
    var _a;
    const worklog_db = db;
    // let promotion_level = getPromotionLevelSync(worklog_db, member_id, startTimestamp)
    const entries = ((_a = worklog_db.data[member_id]) !== null && _a !== void 0 ? _a : []).sort((entryA, entryB) => entryA.timestamp - entryB.timestamp).filter(entry => entry.timestamp >= startTimestamp && entry.timestamp <= endTimestamp);
    // print("entries: ", entries)
    let totalTimeMS = 0.0;
    // let totalUSD = 0.0
    // let currentWage = BASE_WAGE + (promotion_level * PROMOTION_RATE)
    let sessions = [];
    const addTime = (startMs, endMs) => {
        const ms = endMs - startMs;
        totalTimeMS += ms;
        sessions.push({
            range: [startMs, endMs],
            duration: ms,
            exp: ms * rates_1.default.COWORK_PER_MS,
        });
        // totalUSD += (ms / HOUR) * currentWage
    };
    let lastClockInTime = null;
    for (const entry of entries) {
        if (entry.clock_in) {
            lastClockInTime = entry.timestamp;
        }
        else if (lastClockInTime != null) {
            addTime(lastClockInTime, entry.timestamp);
            lastClockInTime = null;
        }
    }
    // Count (supposed) current time in VC
    if (lastClockInTime != null) {
        addTime(lastClockInTime, Date.now());
    }
    const hours = Math.floor(totalTimeMS / HOUR);
    const mins = Math.floor((totalTimeMS - (hours * HOUR)) / MIN);
    const secs = Math.floor((totalTimeMS - (hours * HOUR) - (mins * MIN)) / SEC);
    const ms = Math.floor((totalTimeMS - (hours * HOUR) - (mins * MIN) - (secs * SEC)));
    return {
        in_ms: totalTimeMS,
        in_hours: (totalTimeMS / HOUR),
        clock: `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(ms).padStart(3, '0')}`,
        fancy: `${String(hours)}h ${String(mins)}m ${String(secs)}s ${String(ms).padStart(3, '0')}ms`,
        sessions
        // usd: totalUSD,
        // usd_formatted: `$${totalUSD.toFixed(2)}`
    };
}
function getLatestEntrySync(db, member_id, type = undefined) {
    const worklog_db = db;
    if (worklog_db.data[member_id] == undefined) {
        return undefined;
    }
    const entries = worklog_db.data[member_id]
        .filter(entry => type == undefined || entry.clock_in == type);
    if (entries.length == 0) {
        return undefined;
    }
    return entries[entries.length - 1];
}
function getLatestEntry(member_id_1) {
    return __awaiter(this, arguments, void 0, function* (member_id, type = undefined) {
        const db = yield (0, db_1.WorklogDB)();
        return getLatestEntrySync(db, member_id, type);
    });
}
const calcSuperOrdinal = (timestamp) => Math.round(luxon_1.DateTime.fromMillis(timestamp).startOf('day').diff(luxon_1.DateTime.fromMillis(0).startOf('day'), "days").days);
exports.calcSuperOrdinal = calcSuperOrdinal;
const timestampFromSuperOrdinal = (superOrdinal) => luxon_1.DateTime.fromMillis(0).startOf('day').plus(luxon_1.Duration.fromObject({ days: Number(superOrdinal) })).toMillis();
exports.timestampFromSuperOrdinal = timestampFromSuperOrdinal;
const calcStartOfDay = (timestamp) => luxon_1.DateTime.fromMillis(timestamp).startOf('day').toMillis();
exports.calcStartOfDay = calcStartOfDay;
const calcEndOfDay = (timestamp) => luxon_1.DateTime.fromMillis(timestamp).endOf('day').toMillis();
exports.calcEndOfDay = calcEndOfDay;
const calcMyWeekDay = (timestamp) => (0, modulo_1.modulo)(((0, modulo_1.modulo)(luxon_1.DateTime.fromMillis(timestamp).weekday, 7) - 1), 7);
exports.calcMyWeekDay = calcMyWeekDay;
function getHeatMapData(member_id) {
    return __awaiter(this, void 0, void 0, function* () {
        const dayMap = yield getDayMap(member_id);
        const dayMapKeys = Object.keys(dayMap);
        if (dayMapKeys.length == 0) {
            return { startDay: 0, data: [] };
        }
        // const startDay = calcMyWeekDay()
        const highestDayHours = Array.from(Object.values(dayMap)).reduce((prev, curr) => Math.max(prev, curr), 0.0);
        print("highestDayHours: ", highestDayHours);
        return { startDay: (0, exports.timestampFromSuperOrdinal)(dayMapKeys[dayMapKeys.length - 1]), data: Object.values(dayMap).map(hours => (hours / highestDayHours)) };
    });
}
function getDayMap(member_id) {
    return __awaiter(this, void 0, void 0, function* () {
        var _a;
        const db = yield (0, db_1.WorklogDB)();
        // const startTimestamp = DateTime.now().minus(Duration.fromObject({days: CELL_COUNT})).startOf('day').toMillis()
        const startTimestamp = 0.0;
        const endTimestamp = Date.now();
        const entries = ((_a = db.data[member_id]) !== null && _a !== void 0 ? _a : [])
            .sort((entryA, entryB) => entryA.timestamp - entryB.timestamp)
            .filter(entry => entry.timestamp >= startTimestamp && entry.timestamp <= endTimestamp)
            .filter(entry => entry.type == "time_punch");
        // if (entries.length == 0) { return {} }
        if (entries.length > 0 && entries[0].clock_in == false) {
            const dayStartTimestamp = luxon_1.DateTime.fromMillis(entries[0].timestamp)
                .startOf('day')
                .toMillis();
            entries.unshift({
                type: "time_punch",
                clock_in: true,
                timestamp: dayStartTimestamp,
            });
        }
        // let highestDayHours = 0.0
        // ((7 % 7) - 1) % 7
        // let startDay = modulo((modulo(DateTime.fromMillis(entries[entries.length-1].timestamp).weekday, 7) - 1), 7)
        let dayMap = {};
        // let data: number[] = []
        let lastClockInTime = null;
        let lastOrdinal = null;
        const trackDay = (start, end) => {
            const startOrd = (0, exports.calcSuperOrdinal)(start);
            const endOrd = (0, exports.calcSuperOrdinal)(end);
            if (startOrd == endOrd) {
                dayMap[String(startOrd)] += (end - start) * rates_1.default.COWORK_PER_MS;
            }
            else {
                dayMap[String(startOrd)] += ((0, exports.calcEndOfDay)(start) - start) * rates_1.default.COWORK_PER_MS;
                dayMap[String(endOrd)] += (end - (0, exports.calcStartOfDay)(end)) * rates_1.default.COWORK_PER_MS;
            }
            // for (const ord of [startOrd, endOrd]) {
            //   if (dayMap[String(ord)] > highestDayHours) {
            //     highestDayHours = dayMap[String(ord)]
            //   }
            // }
        };
        for (const entry of entries) {
            const superOrdinal = (0, exports.calcSuperOrdinal)(entry.timestamp);
            lastOrdinal = superOrdinal;
            if (dayMap[String(superOrdinal)] == undefined) {
                dayMap[String(superOrdinal)] = 0;
            }
            if (entry.clock_in) {
                lastClockInTime = entry.timestamp;
            }
            else if (lastClockInTime != null) {
                // const clockInOrdinal = lastClockInTime
                trackDay(lastClockInTime, entry.timestamp);
                lastClockInTime = null;
            }
        }
        if (lastClockInTime != null && lastOrdinal != null) {
            print("still in vc...");
            const superOrdinal = (0, exports.calcSuperOrdinal)(Date.now());
            if (lastOrdinal == superOrdinal) {
                trackDay(lastClockInTime, Date.now());
            }
            else {
                const endOfDay = (0, exports.calcEndOfDay)(lastClockInTime);
                trackDay(lastClockInTime, endOfDay);
            }
        }
        const dayMapKeys = Object.keys(dayMap);
        if (dayMapKeys.length) {
            for (let i = Number(dayMapKeys[0]); i < Number(dayMapKeys[dayMapKeys.length - 1]); i++) {
                if (dayMap[String(i)] == undefined) {
                    dayMap[String(i)] = 0.0;
                }
            }
        }
        const post_db = yield (0, db_2.ShowcasePostDB)();
        const member_posts = post_db.data.filter(entry => entry.author_id == member_id);
        for (const entry of member_posts) {
            const superOrdinal = (0, exports.calcSuperOrdinal)(entry.post_timestamp);
            if (dayMap[String(superOrdinal)] == undefined) {
                dayMap[String(superOrdinal)] = 0.0;
            }
            dayMap[String(superOrdinal)] += entry.reacts * rates_1.default.PER_REACT;
        }
        print("dayMap: ", dayMap);
        // return { startDay, data: Object.values(dayMap).map(hours => (hours / highestDayHours)) }
        return dayMap;
    });
}
// export async function getPromotionLevel(member_id: string, as_of: number = 0): Promise<number> {
//   const db = await WorklogDB()
//   return getPromotionLevelSync(db, member_id, as_of)
// }
// export function getPromotionLevelSync(db: Low<WorkLogData>, member_id: string, as_of: number = 0): number {
//   if (db.data[member_id] == undefined) { return 0 }
//   return db.data[member_id].filter(entry => entry.timestamp <= as_of && entry.type == "promotion").length
// }
