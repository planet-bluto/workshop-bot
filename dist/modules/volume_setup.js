"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const promises_1 = __importDefault(require("node:fs/promises"));
const path_1 = __importDefault(require("path"));
const FOLDERS = ["db", "img"];
for (const folder of FOLDERS) {
    try {
        promises_1.default.mkdir(path_1.default.join(process.env.RAILWAY_VOLUME_MOUNT_PATH, folder)).catch(reason => {
            print("Already exists: ", folder);
        });
    }
    catch (err) {
        print("Already exists: ", folder);
    }
}
