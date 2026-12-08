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
exports.WorkLogCommand = exports.WorkCardEmbed = void 0;
const discord_js_1 = require("discord.js");
const client_1 = require("../client");
const calc_1 = require("../work_logging/calc");
const embed_1 = require("../work_logging/embed");
const api_1 = require("../levels/api");
const db_1 = require("../reacts/db");
const WorkCardEmbed = (memberOrId) => __awaiter(void 0, void 0, void 0, function* () {
    var _a;
    const guild = yield client_1.client.guilds.fetch(process.env.GUILD_ID);
    const targetMember = typeof (memberOrId) == "string" ? (yield guild.members.fetch(memberOrId)) : memberOrId;
    const WorkTime = yield (0, calc_1.getWorkTime)(targetMember.id);
    // print(`@${targetMember.username} WorkTime: `, WorkTime)
    const EXP = yield (0, api_1.getEXP)(targetMember.id);
    // const LVL = calcLevel(EXP)
    // const LVLprog = calcLevelProgress(EXP)
    const heatmapData = yield (0, calc_1.getHeatMapData)(targetMember.id);
    const heatmap = yield (0, embed_1.createEmbedImage)(heatmapData, EXP);
    const post_db = yield (0, db_1.ShowcasePostDB)();
    const member_posts = post_db.data.filter(entry => entry.author_id == targetMember.id);
    const totalReactCount = member_posts.reduce((prev, curr) => prev + curr.reacts, 0);
    // await reply(`Total Hours Logged: \`\`${WorkTime.fancy} (${WorkTime.usd_formatted})\`\``, false)
    const attachment = new discord_js_1.AttachmentBuilder(heatmap.buffer)
        .setName("heatmap.png");
    return {
        files: [
            attachment
        ],
        embeds: [
            {
                "color": 0x2765ff,
                "description": `# <:workshop_toolbox:1338226329287524382> <@${targetMember.id}> WORK LOG`,
                "fields": [
                    {
                        "inline": true,
                        "name": "Hours Co-Work'd",
                        "value": `\`\`${WorkTime.fancy}\`\``
                    },
                    {
                        "inline": true,
                        "name": "Total Reacts Earned!",
                        "value": `\`\`${totalReactCount}\`\``
                    },
                    // {
                    //     "inline": true,
                    //     "name": "EXP",
                    //     "value": `\`\`${EXP.toFixed(2)}wp (Lvl. ${calcLevel(EXP)})\`\``
                    // }
                ],
                "image": {
                    "description": `${targetMember.user.username}'s Co-Working HoursHeatmap`,
                    "height": heatmap.height,
                    "url": "attachment://heatmap.png",
                    "width": heatmap.width
                },
                "thumbnail": {
                    "description": `${targetMember.user.username}'s Profile Picture`,
                    "height": 256,
                    "url": ((_a = targetMember.avatarURL({ size: 256 })) !== null && _a !== void 0 ? _a : targetMember.user.avatarURL({ size: 256 })),
                    "width": 256
                },
                "type": discord_js_1.EmbedType.Rich
            }
        ]
    };
});
exports.WorkCardEmbed = WorkCardEmbed;
exports.WorkLogCommand = [
    "worklog",
    [
        new discord_js_1.SlashCommandBuilder()
            .setName("worklog")
            .setDescription("Shows you your work log!")
            .addUserOption(new discord_js_1.SlashCommandUserOption()
            .setRequired(false)
            .setName("user")
            .setDescription("User who's stats will be shown, leave blank for your own")),
        (interaction) => __awaiter(void 0, void 0, void 0, function* () {
            // const reply = (content: string, ephemeral: boolean = false) => ((interaction.replied || interaction.deferred) ? interaction.editReply({
            //   content,
            // }) : interaction.reply({
            //   content,
            //   ...(!ephemeral && { flags: MessageFlags.Ephemeral }),
            // }))
            var _a;
            yield interaction.deferReply();
            const targetUser = ((_a = interaction.options.getUser("user")) !== null && _a !== void 0 ? _a : interaction.user);
            const embedMsgOptions = yield (0, exports.WorkCardEmbed)(targetUser.id);
            yield interaction.editReply(embedMsgOptions);
        })
    ]
];
