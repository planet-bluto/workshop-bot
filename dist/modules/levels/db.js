"use strict";
// import path from 'path'
// import { JSONFilePreset } from 'lowdb/node'
Object.defineProperty(exports, "__esModule", { value: true });
exports.cache = exports.PRESET_DATA = void 0;
exports.PRESET_DATA = {
    exp: {},
    clocked_in: false
};
// wait ts actually a cache
exports.cache = {
    initialized: false,
    data: [],
    coworking_members: []
};
// export const LevelCacheDB = async () => {
//   // const defaultData: LevelCacheData = []
//   return levelCache
// }
