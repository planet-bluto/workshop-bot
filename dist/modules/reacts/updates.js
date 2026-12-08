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
exports.msgReactsUpdate = msgReactsUpdate;
const api_1 = require("../levels/api");
const rates_1 = __importDefault(require("../levels/rates"));
const levelsDB = __importStar(require("../levels/db"));
const db_1 = require("./db");
const api_2 = require("./api");
function msgReactsUpdate(msg) {
    return __awaiter(this, void 0, void 0, function* () {
        // print("Checking msg: ", msg)
        // print("(msg.channel as ThreadChannel)?.parent?.isThreadOnly(): ", (msg.channel as ThreadChannel)?.parent?.isThreadOnly())
        var _a, _b;
        if (((_b = (_a = msg.channel) === null || _a === void 0 ? void 0 : _a.parent) === null || _b === void 0 ? void 0 : _b.isThreadOnly()) ?
            !api_2.MONITORING_CHANNELS.includes(msg.channel.parentId) :
            !api_2.MONITORING_CHANNELS.includes(msg.channelId)) {
            return;
        }
        const refetchedMsg = yield msg.fetch(true);
        print("refetchedMsg: ", refetchedMsg);
        const raw_reacts = refetchedMsg.reactions.cache.toJSON();
        // print("raw_reacts: ", raw_reacts)
        let _user_collector = new Set();
        for (const react of raw_reacts) {
            // const react = await raw_react.fetch()
            const _user_coll = yield react.users.fetch();
            for (const user of _user_coll.toJSON()) {
                _user_collector.add(user);
            }
        }
        const allUsers = Array.from(_user_collector)
            .filter(user => !user.bot && user.id != msg.author.id);
        const uniqueReactCount = allUsers.length;
        const db = yield (0, db_1.ShowcasePostDB)();
        const idx = yield (0, api_2.getOrInitShowcasePost)(db, refetchedMsg);
        const thresholdMet = uniqueReactCount >= api_2.HIGHLIGHT_THRESHOLD;
        const expValue = ((uniqueReactCount * rates_1.default.PER_REACT) * (db.data[idx].for_post_day ? 2 : 1));
        (0, api_1.setEXP)(refetchedMsg.author.id, `${api_1.REACT_EXP_TYPE_PREFIX}${refetchedMsg.id}`, expValue, { timeRange: [msg.createdTimestamp, msg.createdTimestamp] });
        db.data[idx].reacts = uniqueReactCount;
        if (uniqueReactCount > 0) {
            yield db.write();
        }
        if (thresholdMet) {
            yield (0, api_2.highlightMessage)(db, idx);
        }
        else if (db.data[idx].forward_id != undefined) {
            yield (0, api_2.unhighlightMessage)(db, idx);
        }
        if (uniqueReactCount == 0) {
            db.data.splice(idx, 1);
            yield db.write();
        }
        print("reactsDB: ", db.data);
        print("levels: ", levelsDB);
        print("NEW EXP: ", (yield (0, api_1.getEXP)(msg.author.id)));
        print("Leaderboard: ", (yield (0, api_1.getLeaderboard)()));
    });
}
