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
exports.WHOLE_HEIGHT = exports.PROGRESS_BAR_HEIGHT = exports.HEIGHT = exports.CELL_SIZE = exports.CELL_COUNT = exports.COL_COUNT = exports.ROW_COUNT = exports.TOP_SIDE = exports.LEFT_SIDE = exports.PADDING = exports.GAP = exports.WIDTH = void 0;
exports.createEmbedImage = createEmbedImage;
const node_fs_1 = __importDefault(require("node:fs"));
const path_1 = __importDefault(require("path"));
const canvas_1 = require("@napi-rs/canvas");
const colord_1 = require("colord");
const mix_1 = __importDefault(require("colord/plugins/mix"));
(0, colord_1.extend)([mix_1.default]);
const luxon_1 = require("luxon");
// import { client } from "../client";
const base_1 = require("../timeblocks/base");
const calc_1 = require("./calc");
const api_1 = require("../levels/api");
// export const calcMyWeekDay = (timestamp: number) => modulo((modulo(DateTime.fromMillis(timestamp).weekday, 7) - 1), 7);
exports.WIDTH = 800;
exports.GAP = 8.5;
exports.PADDING = 10;
exports.LEFT_SIDE = 60;
exports.TOP_SIDE = 32;
exports.ROW_COUNT = 7;
exports.COL_COUNT = 20;
exports.CELL_COUNT = exports.COL_COUNT * exports.ROW_COUNT;
exports.CELL_SIZE = (exports.WIDTH - ((exports.GAP * (exports.COL_COUNT - 1)) + (exports.PADDING * 2) + exports.LEFT_SIDE)) / exports.COL_COUNT;
exports.HEIGHT = Math.ceil((exports.ROW_COUNT * exports.CELL_SIZE) + (exports.PADDING * 2) + (exports.GAP * (exports.ROW_COUNT - 1)) + exports.TOP_SIDE);
exports.PROGRESS_BAR_HEIGHT = 32;
const PROGRESS_BAR_Y_MARGIN = 48;
const PROGRESS_BAR_X = exports.PADDING;
const PROGRESS_BAR_Y = exports.HEIGHT + PROGRESS_BAR_Y_MARGIN;
const PROGRESS_BAR_WIDTH = exports.WIDTH - PROGRESS_BAR_X - exports.PADDING;
exports.WHOLE_HEIGHT = exports.HEIGHT + PROGRESS_BAR_Y_MARGIN + exports.PROGRESS_BAR_HEIGHT + exports.PADDING;
// client.on("messageCreate", (msg) => {if (msg.content == "!gridtest") { createEmbedImage() }})
canvas_1.GlobalFonts.registerFromPath(path_1.default.join(process.env.CANVAS_DIR, 'fonts', 'NunitoSans.ttf'), 'NunitoSans');
function createEmbedImage(heatmapData, EXP) {
    return __awaiter(this, void 0, void 0, function* () {
        const LVL = (0, api_1.calcLevel)(EXP);
        const LVLprog = (0, api_1.calcLevelProgress)(EXP);
        // print("heatmapData: ", heatmapData)
        // print("WIDTH: ", WIDTH)
        // print("HEIGHT: ", HEIGHT)
        // print("CELL_SIZE: ", CELL_SIZE)
        const usableData = heatmapData.data.slice(-exports.CELL_COUNT);
        const dataToMap = Array.from(new Array(exports.COL_COUNT * exports.ROW_COUNT))
            .map(() => 0.0);
        dataToMap.splice(exports.CELL_COUNT - usableData.length - (6 - (0, calc_1.calcMyWeekDay)(heatmapData.startDay)), usableData.length, ...usableData);
        // print("dataToMap: ", dataToMap)
        const firstVisibleOrdinal = (0, calc_1.calcSuperOrdinal)(heatmapData.startDay) + (6 - (0, calc_1.calcMyWeekDay)(heatmapData.startDay)) - exports.CELL_COUNT;
        // print("firstVisibleOrdinal: ", firstVisibleOrdinal)
        const dtFromIdx = i => luxon_1.DateTime.fromMillis((0, calc_1.timestampFromSuperOrdinal)(firstVisibleOrdinal + i));
        const canvas = (0, canvas_1.createCanvas)(exports.WIDTH, exports.WHOLE_HEIGHT);
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = "#024aca";
        let cellImg;
        try {
            cellImg = yield (0, canvas_1.loadImage)(path_1.default.join(process.env.CANVAS_DIR, 'img', 'cell.png'));
        }
        catch (err) {
            print("oops: ", err);
            return undefined;
        }
        for (let x = 0; x < exports.COL_COUNT; x++) {
            for (let y = 0; y < exports.ROW_COUNT; y++) {
                ctx.drawImage(cellImg, exports.LEFT_SIDE + exports.PADDING + (x * exports.GAP) + (x * exports.CELL_SIZE), exports.TOP_SIDE + exports.PADDING + (y * exports.GAP) + (y * exports.CELL_SIZE), exports.CELL_SIZE, exports.CELL_SIZE);
            }
        }
        const cells = yield (0, canvas_1.loadImage)(canvas.toBuffer("image/png"));
        ctx.clearRect(0, 0, exports.WIDTH, exports.HEIGHT);
        // ctx.globalCompositeOperation ='source-in'
        // print("(COL_COUNT * ROW_COUNT): ", (COL_COUNT * ROW_COUNT))
        for (let y = 0; y < exports.ROW_COUNT; y++) {
            for (let x = 0; x < exports.COL_COUNT; x++) {
                var i = (x * exports.ROW_COUNT) + y;
                // var mult = i / (COL_COUNT * ROW_COUNT)
                // print(`(${x}, ${y}): ${i} (${mult})`)
                // const dt = dtFromIdx(i)
                const idxSuperOrd = firstVisibleOrdinal + i;
                const nowSuperOrd = (0, calc_1.calcSuperOrdinal)(luxon_1.DateTime.now().toMillis());
                // print(`${idxSuperOrd} > ${nowSuperOrd}`)
                ctx.fillStyle =
                    (idxSuperOrd + 1) > nowSuperOrd ?
                        "#00000000" :
                        dataToMap[i] == 0 ?
                            "#2828287c" :
                            (0, colord_1.colord)("#282828").mix((0, colord_1.colord)("#2765ff"), dataToMap[i], "rgb").toHex();
                ctx.fillRect(exports.LEFT_SIDE + exports.PADDING + (x * exports.GAP) + (x * exports.CELL_SIZE), exports.TOP_SIDE + exports.PADDING + (y * exports.GAP) + (y * exports.CELL_SIZE), exports.CELL_SIZE, exports.CELL_SIZE);
            }
        }
        const fills = yield (0, canvas_1.loadImage)(canvas.toBuffer("image/png"));
        ctx.clearRect(0, 0, exports.WIDTH, exports.HEIGHT);
        ctx.drawImage(cells, 0, 0);
        ctx.globalCompositeOperation = "source-in";
        ctx.drawImage(fills, 0, 0);
        const squares = yield (0, canvas_1.loadImage)(canvas.toBuffer("image/png"));
        ctx.reset();
        ctx.fillStyle = "#1515159c";
        ctx.fillRect(0, 0, exports.WIDTH, exports.WHOLE_HEIGHT);
        ctx.drawImage(squares, 0, 0);
        for (const weekday of base_1.WEEKDAYS) {
            const y = base_1.WEEKDAYS.indexOf(weekday);
            ctx.fillStyle = "#ffffff33";
            ctx.textAlign = "left";
            ctx.textBaseline = "top";
            ctx.font = "700 32px NunitoSans";
            ctx.fillText(`${weekday[0]}${weekday[1].toLowerCase()}`, exports.PADDING, exports.TOP_SIDE + exports.PADDING + (y * exports.GAP) + (y * exports.CELL_SIZE));
        }
        for (let i = exports.CELL_COUNT - 1; i > -1; i--) {
            // print("i: ", i)
            const x = Math.floor(i / exports.ROW_COUNT);
            // const y = i - (Math.floor(i / ROW_COUNT) * ROW_COUNT)
            const dt = dtFromIdx(i);
            if (dt.day == 1) {
                ctx.font = "1000 24px NunitoSans";
                ctx.textAlign = "center";
                ctx.fillText(`${dt.monthShort.toUpperCase()}`, exports.LEFT_SIDE + exports.PADDING + (x * exports.GAP) + (x * exports.CELL_SIZE) + (exports.CELL_SIZE / 2), exports.PADDING);
            }
        }
        ctx.font = "900 24px NunitoSans";
        ctx.textAlign = "left";
        ctx.fillText(`LVL ${LVL} (${(LVLprog * 100).toFixed(2)}%)`, PROGRESS_BAR_X, PROGRESS_BAR_Y - 28);
        ctx.fillStyle = "#ffffff20";
        ctx.font = "900 24px NunitoSans";
        ctx.textAlign = "right";
        ctx.fillText(`[ ${EXP.toFixed(2)}WP / ${(0, api_1.calcEXPinLevel)(LVL + 1).toFixed(2)}WP ]`, PROGRESS_BAR_X + PROGRESS_BAR_WIDTH, PROGRESS_BAR_Y - 28);
        ctx.fillStyle = "#282828";
        ctx.fillRect(PROGRESS_BAR_X, PROGRESS_BAR_Y, PROGRESS_BAR_WIDTH, exports.PROGRESS_BAR_HEIGHT);
        // print("LVLprog: ", LVLprog)
        ctx.fillStyle = "#2765ff";
        ctx.fillRect(PROGRESS_BAR_X, PROGRESS_BAR_Y, PROGRESS_BAR_WIDTH * LVLprog, exports.PROGRESS_BAR_HEIGHT);
        return {
            width: exports.WIDTH,
            height: exports.WHOLE_HEIGHT,
            buffer: canvas.toBuffer("image/png")
        };
    });
}
createEmbedImage({
    startDay: luxon_1.DateTime.now().startOf('day').toMillis(),
    data: [0.1, 0.25, 0.5, 1.0]
}, 230).then(grid => { if (grid) {
    node_fs_1.default.writeFile("out.png", grid.buffer, () => { });
} });
