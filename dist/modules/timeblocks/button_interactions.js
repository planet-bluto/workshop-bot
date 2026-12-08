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
const client_1 = require("../client");
const role_upkeep_1 = require("../role_upkeep");
const base_1 = require("./base");
client_1.client.on(discord_js_1.Events.InteractionCreate, (raw_interaction) => __awaiter(void 0, void 0, void 0, function* () {
    var _a;
    if (!raw_interaction.isButton()) {
        return;
    }
    const interaction = raw_interaction;
    let deferred = false;
    try {
        yield interaction.deferReply({ flags: discord_js_1.MessageFlags.Ephemeral });
        deferred = true;
    }
    catch (err) {
        return err;
    }
    const reply = (content) => interaction.editReply({
        content,
    });
    if (!interaction.customId.startsWith("TIMEBLOCK_")) {
        yield reply("Error, invalid customId");
        return;
    }
    const customIdBits = interaction.customId.split("_");
    if (customIdBits.length != 3) {
        yield reply("Error, invalid customIdBits length");
        return;
    }
    const raw_day = customIdBits[1];
    const dayBits = raw_day.split(".");
    const raw_timeblock = customIdBits[2];
    const mode = (_a = dayBits[1]) !== null && _a !== void 0 ? _a : "TOGGLE";
    // const db = await TimeblockRoleMapDB()
    // const guild = await client.guilds.fetch(process.env.GUILD_ID)
    const days = dayBits[0] == "ALL" ? base_1.WEEKDAYS : [raw_day];
    const timeblocks = raw_timeblock == "ALL" ? base_1.TIMEBLOCKS : [raw_timeblock];
    let operationLog = [];
    let add_operations = [];
    let remove_operations = [];
    const member_refetched = yield interaction.member.fetch(true);
    for (const timeblock of timeblocks) {
        for (const day of days) {
            const timeblockId = `${day}_${timeblock}`;
            const roleName = `${day} - ${timeblock} BLOCK`;
            let pending_role = yield (0, role_upkeep_1.getOrCreateRole)("timeblock", timeblockId, roleName);
            if (pending_role == null) {
                // await reply("Error, couldn't find or create timeblock role")
                operationLog.push({ success: false, content: `⚠ Error occured processing [ ${roleName} ] (Error Code 1: Couldn't find or create timeblock role)` });
                // errored = true
                continue;
            }
            const hasRole = member_refetched.roles.cache.has(pending_role.id);
            const operation = (mode == "TOGGLE" ? (hasRole ? 'remove' : 'add') : mode.toLowerCase());
            (operation == 'add' ? add_operations : remove_operations).push(pending_role.id);
            operationLog.push({ success: true, content: `${operation == "remove" ? `- Removed [ ${roleName} ] role` : `+ Added [ ${roleName} ] role`}` });
        }
    }
    if (add_operations.length > 0) {
        yield member_refetched.roles.add(add_operations);
    }
    if (remove_operations.length > 0) {
        yield member_refetched.roles.remove(remove_operations);
    }
    let header = "";
    const results = operationLog.map(entry => entry.success);
    const all_success = results.every(success => success);
    const all_failed = results.every(success => (!success));
    if (all_success) {
        header = "✅ Success!";
    }
    else if (all_failed) {
        header = "❌ Failed...";
    }
    else {
        header = `:warning: Some errors (${results.filter(success => (!success)).length}) occured...\n-# Notify <@&${process.env.MOD_ROLE_ID}> about this error to get things settled!`;
    }
    yield reply([
        `# ${header}`,
        `\`\`\`diff`,
        `${operationLog.map(entry => entry.content).join("\n")}`,
        `\`\`\``
    ].join("\n"));
}));
