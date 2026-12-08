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
exports.LeaderboardCommand = void 0;
const discord_js_1 = require("discord.js");
const client_1 = require("../client");
const api_1 = require("../levels/api");
const api_2 = require("../reacts/api");
const calc_1 = require("../work_logging/calc");
function LeaderboardEmbed() {
    return __awaiter(this, arguments, void 0, function* (options = {}) {
        const leaderboard = yield (0, api_1.getLeaderboard)(Object.assign({}, options));
        const top3members = leaderboard.slice(0, Math.min(leaderboard.length, 3));
        const top3decor = [
            { label: "1ST", color: "#ffbf00", emoji: "🥇" },
            { label: "2ND", color: "#d3d3d3", emoji: "🥈" },
            { label: "3RD", color: "#92420d", emoji: "🥉" },
        ];
        const guild = yield client_1.client.guilds.fetch(process.env.GUILD_ID);
        const expToDecor = {};
        const embed_proms = top3members.map((entry) => __awaiter(this, void 0, void 0, function* () {
            var _a;
            let decor;
            if (expToDecor[String(entry.exp)] == undefined) {
                decor = top3decor.shift();
                expToDecor[String(entry.exp)] = decor;
            }
            else {
                decor = expToDecor[String(entry.exp)];
            }
            // print("decor: ", decor)
            const user = yield client_1.client.users.fetch(entry.member_id);
            const workTime = yield (0, calc_1.getWorkTime)(entry.member_id);
            const totalReactCount = yield (0, api_2.getTotalReactCount)(entry.member_id);
            return {
                "description": [
                    `# ${decor.emoji} \`\`${decor.label}\`\` <@${entry.member_id}>`,
                    `-# **Lvl. ${(0, api_1.calcLevel)((_a = entry.exp) !== null && _a !== void 0 ? _a : 0)} - \`\`${entry.exp.toFixed(2)}\`\`** | **Hours:** \`\`${workTime.fancy}\`\` | **Reacts:** \`\`${totalReactCount}\`\``
                ].join("\n"),
                "color": Number("0x" + decor.color.replace("#", "")),
                "thumbnail": {
                    "url": (user.avatarURL({ size: 256 }))
                }
            };
        }));
        const embeds = yield Promise.all(embed_proms);
        return {
            "content": "# 🏆 ALL-TIME LEADERBOARD 🏆",
            "flags": 0,
            "embeds": embeds
        };
    });
}
exports.LeaderboardCommand = [
    "leaderboard",
    [
        new discord_js_1.SlashCommandBuilder()
            .setName("leaderboard")
            .setDescription("Shows the work points leaderboard!"),
        (interaction) => __awaiter(void 0, void 0, void 0, function* () {
            // const reply = (content: string, ephemeral: boolean = false) => ((interaction.replied || interaction.deferred) ? interaction.editReply({
            //   content,
            // }) : interaction.reply({
            //   content,
            //   ...(!ephemeral && { flags: MessageFlags.Ephemeral }),
            // }))
            yield interaction.deferReply();
            const embedMsgOptions = yield LeaderboardEmbed();
            yield interaction.editReply(embedMsgOptions);
        })
    ]
];
