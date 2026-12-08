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
exports.createRole = exports.getOrCreateRole = exports.safeFetchRole = exports.RoleDict = exports.RoleMapDB = void 0;
exports.timeblockRoleUpkeep = timeblockRoleUpkeep;
exports.levelRoleUpkeep = levelRoleUpkeep;
const discord_js_1 = require("discord.js");
const client_1 = require("./client");
const base_1 = require("./timeblocks/base");
const node_1 = require("lowdb/node");
const path_1 = __importDefault(require("path"));
// First time I was semi-competent with regex and I didn't need it- NVM
const TimeblockRoleNameRegex = /[A-Z]{3}\ \-\ [A-F]\ BLOCK/m;
const LevelRoleNameRegex = /Lvl\.\ ([1-9]|[1-9][0-9]|100){1,}\ Worker/m;
const RoleMapDB = (type) => {
    let defaultData = {};
    return (0, node_1.JSONFilePreset)(path_1.default.join(process.env.RAILWAY_VOLUME_MOUNT_PATH, 'db', `${type}_role_map.json`), defaultData);
};
exports.RoleMapDB = RoleMapDB;
exports.RoleDict = {
    timeblock: {
        fetchDB: () => (0, exports.RoleMapDB)("timeblock"),
        upkeep: timeblockRoleUpkeep,
        nameMaker: (key) => `${key.split("_")[0]} - ${key.split("_")[1]} BLOCK`,
        sortFunc: (a, b) => {
            const dayA = a.split("_")[0];
            const blockA = a.split("_")[1];
            const dayB = b.split("_")[0];
            const blockB = b.split("_")[1];
            if (dayA != dayB) {
                return base_1.WEEKDAYS.indexOf(dayA) - base_1.WEEKDAYS.indexOf(dayB);
            }
            else {
                return base_1.TIMEBLOCKS.indexOf(blockA) - base_1.TIMEBLOCKS.indexOf(blockB);
            }
        },
        headerRoleId: process.env.TIMEBLOCK_HEADER_ROLE,
        regex: TimeblockRoleNameRegex
    },
    levels: {
        fetchDB: () => (0, exports.RoleMapDB)("levels"),
        upkeep: levelRoleUpkeep,
        nameMaker: (key) => `Lvl. ${key} Worker`,
        sortFunc: (a, b) => Number(a.split(" ")[1]) - Number(b.split(" ")[1]),
        headerRoleId: process.env.LEVELS_HEADER_ROLE,
        regex: LevelRoleNameRegex
    },
};
const safeFetchRole = (roleId) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const guild = yield client_1.client.guilds.fetch(process.env.GUILD_ID);
        return (yield guild.roles.fetch(roleId));
    }
    catch (_err) {
        return null;
    }
});
exports.safeFetchRole = safeFetchRole;
const getOrCreateRole = (type, key, roleName) => __awaiter(void 0, void 0, void 0, function* () {
    const { fetchDB } = exports.RoleDict[type];
    const db = yield fetchDB();
    let pending_role = yield (db.data[key] ? (0, exports.safeFetchRole)(db.data[key]) : (0, exports.createRole)(type, key, roleName));
    if (pending_role == null) {
        pending_role = yield (0, exports.createRole)(type, key, roleName);
    }
    if (pending_role != null && db.data[key] != (pending_role === null || pending_role === void 0 ? void 0 : pending_role.id)) {
        db.data[key] = pending_role.id;
        yield db.write();
    }
    return pending_role;
});
exports.getOrCreateRole = getOrCreateRole;
const createRole = (type_1, key_1, roleName_1, ...args_1) => __awaiter(void 0, [type_1, key_1, roleName_1, ...args_1], void 0, function* (type, key, roleName, doUpkeep = true) {
    print(type, key, roleName);
    const { fetchDB } = exports.RoleDict[type];
    const db = yield fetchDB();
    const guild = yield client_1.client.guilds.fetch(process.env.GUILD_ID);
    const newRole = yield guild.roles.create({
        name: roleName
    });
    // if (newRole == null || newRole == undefined) { return }
    db.data[key] = newRole.id;
    if (newRole != null && db.data[key] != (newRole === null || newRole === void 0 ? void 0 : newRole.id)) {
        db.data[key] = newRole.id;
        yield db.write();
    }
    // Sorting Func....
    // const entries = Object.keys(db.data)
    // .sort(sortFunc)
    // .map(key => ([key, db.data[key]]))
    // db.data = Object.fromEntries(entries)
    // await db.write()
    // await sortRoles(type)
    // if (doUpkeep) {await upkeep()}
    // const timeblockHeaderRole = await guild.roles.fetch(headerRoleId)
    // const positionPayload = Object.values(db.data).map((role, idx) => ({
    //   role,
    //   position: timeblockHeaderRole.rawPosition - (idx + 1)
    // }))
    // await guild.roles.setPositions(positionPayload)
    return newRole;
});
exports.createRole = createRole;
const sortRoles = (type) => __awaiter(void 0, void 0, void 0, function* () {
    const { fetchDB, sortFunc, headerRoleId } = exports.RoleDict[type];
    const guild = yield client_1.client.guilds.fetch(process.env.GUILD_ID);
    const db = yield fetchDB();
    const entries = Object.keys(db.data)
        .sort(sortFunc)
        .map(key => ([key, db.data[key]]));
    yield db.write();
    db.data = Object.fromEntries(entries);
    // let headerRole = await guild.roles.fetch(headerRoleId)
    let idx = 0;
    for (const roleId of Object.values(db.data)) {
        const headerRole = yield guild.roles.fetch(headerRoleId);
        yield guild.roles.setPosition(roleId, headerRole.rawPosition - (idx + 1));
        idx += 1;
    }
    // const positionPayload = Object.values(db.data).map((role, idx) => ({
    //   role,
    //   position: headerRole.rawPosition - (idx + 1)
    // }))
    // await guild.roles.setPositions(positionPayload)
});
const generalUpkeep = (type) => __awaiter(void 0, void 0, void 0, function* () {
    const { fetchDB, nameMaker, regex } = exports.RoleDict[type];
    const db = yield fetchDB();
    const guild = yield client_1.client.guilds.fetch(process.env.GUILD_ID);
    const roles = yield guild.roles.fetch();
    // print("roles => ", roles.map(role => ({
    //   id: role.id,
    //   name: role.name,
    //   position: role.position,
    //   rawPosition: role.rawPosition
    // })))
    const databasedIds = Object.keys(db.data);
    // print("databasedIds: ", databasedIds)
    let rolesToPurge = roles.toJSON().filter(role => regex.test(role.name)).map(role => role.name);
    for (const id of databasedIds) {
        const roleName = nameMaker(id);
        rolesToPurge = rolesToPurge.filter(thisRoleName => thisRoleName != roleName);
        let foundRoles = roles.filter(role => role.name == roleName);
        const databasedRoleId = db.data[id];
        // Remove undatabased...
        const undatabasedRoles = foundRoles.filter(role => role.id != databasedRoleId);
        for (const [undatabasedRoleId, undatabasedRole] of undatabasedRoles) {
            yield undatabasedRole.delete();
            foundRoles = foundRoles.filter(role => role.id != undatabasedRoleId);
        }
        // Create missing role if none exist...
        if (foundRoles.size == 0) {
            yield (0, exports.createRole)(type, id, roleName, false);
        }
    }
    print("rolesToPurge: ", rolesToPurge);
    if (rolesToPurge.length > 0) {
        const foundRoles = (yield guild.roles.fetch()).toJSON().filter(role => rolesToPurge.includes(role.name));
        for (const foundRole of foundRoles) {
            yield foundRole.delete();
        }
    }
    yield sortRoles(type);
    return { db, guild };
});
function timeblockRoleUpkeep() {
    return __awaiter(this, void 0, void 0, function* () {
        const { db, guild } = yield generalUpkeep("timeblock");
        // COLORING...
    });
}
function levelRoleUpkeep() {
    return __awaiter(this, void 0, void 0, function* () {
        const { db, guild } = yield generalUpkeep("levels");
        // COLORING...
    });
}
client_1.client.on(discord_js_1.Events.ClientReady, () => __awaiter(void 0, void 0, void 0, function* () {
    yield timeblockRoleUpkeep();
    yield levelRoleUpkeep();
}));
