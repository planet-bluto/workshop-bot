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
const client_1 = require("../client");
const role_upkeep_1 = require("../role_upkeep");
const api_1 = require("./api");
const worklog_1 = require("../commands/worklog");
api_1.LevelEvents.on("level_up", (member_id, newLVL) => __awaiter(void 0, void 0, void 0, function* () {
    const db = yield (0, role_upkeep_1.RoleMapDB)("levels");
    const lvlId = String(newLVL);
    let roleName = `Lvl. ${newLVL} Worker`; // Lvl. 1 Worker ...yea that's fine
    const guild = yield client_1.client.guilds.fetch(process.env.GUILD_ID);
    const member = yield guild.members.fetch(member_id);
    let pending_role = yield (0, role_upkeep_1.getOrCreateRole)("levels", lvlId, roleName);
    yield Promise.all([
        member.roles.remove(Object.keys(db.data).filter(roleId => roleId != pending_role.id)),
        member.roles.add(pending_role),
    ]);
    const statusChannel = (yield guild.channels.fetch(process.env.STATUS_CHANNEL_ID));
    const embedMsgOptions = yield (0, worklog_1.WorkCardEmbed)(member);
    yield statusChannel.send(Object.assign(embedMsgOptions, {
        content: `# *<@${member.id}> has leveled up to...* \`\`Lvl. ${newLVL}\`\`!`
    }));
}));
