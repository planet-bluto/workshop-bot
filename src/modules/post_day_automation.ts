import { DateTime } from "luxon";
import schedule from "node-schedule"
import { client } from "./client";
import { GuildScheduledEventStatus, PermissionFlagsBits, TextChannel } from "discord.js";

const MSG_TEMPLATE = {
  "content": "",
  "tts": false,
  "flags": 32768,
  "embeds": [],
  "components": [
    {
      "id": 921664642,
      "type": 12,
      "items": [
        {
          "media": {
            "url": "https://files.planet-bluto.net/monthly_post_day_header.png"
          }
        }
      ]
    },
    {
      "id": 596859715,
      "type": 10,
      "content": "-# <@&1577772745704472636>\n# ‼️ POST-DAY HAS STARTED!!\n- Have you been working on anything big this month?\n- Have a whole bunch of portfolio pieces you want eyes on?\n- Just want to showoff something you've made recently?\n## Today's the day to post here and give eyes to others' in this 24 hour event!\n- This event is to *motivate people to showcase their work, get people to interact with each other in the same, have a monthly goal to aim for, and give eyes to other people in the community!*\n- **This channel has decently long slowmode! You may post multiple times a day if the slowmode allows you to do so!**\n\n-# ✨ And Remember, you get **Double Work Points** for the ``/worklog`` and ``/leaderboard`` Toolbox commands\n\n# You can always add or remove the ping role for this event at <id:customize>"
    }
  ],
  "actions": {}
}

const FRIDAY = 5

function weekdayDistanceToWeekday(checking_weekday: number, base_weekday: number) {
  return (base_weekday - checking_weekday) + (checking_weekday > base_weekday ? 7 : 0)
}

function firstWeekdayOfMonth(month: number, weekday: number) {
  const firstDayOfMonth = DateTime.fromObject({
    month: month,
    day: 1
  })

  const dist = weekdayDistanceToWeekday(firstDayOfMonth.weekday, weekday)
  const result = firstDayOfMonth.plus({days: dist})

  return result.day
  // return (FRIDAY - weekday) + (weekday > FRIDAY ? 7 : 0)
}

const rule = new schedule.RecurrenceRule();
rule.minute = 0;
rule.hour = 16;
rule.tz = 'Etc/UTC';

schedule.scheduleJob(rule, main);

function firstFridayInfo() {
  const now = DateTime.now()
  const firstFridayOfMonth = firstWeekdayOfMonth(now.month, FRIDAY)

  // if (!(firstFridayOfMonth == now.day || (firstFridayOfMonth + 1) == now.day)) { return }
  const isValid = (firstFridayOfMonth == now.day || (firstFridayOfMonth + 1) == now.day)
  const isFriday = firstFridayOfMonth == now.day

  return {firstFridayOfMonth, isValid, isFriday}
}

// console.log("firstFridayInfo(): ", firstFridayInfo())
// client.on(Events.ClientReady, main)

async function main() {
  console.log("firstFridayInfo(): ", firstFridayInfo())

  const {isValid, isFriday} = firstFridayInfo()

  if (!isValid) { return }

  const postDayChannel = (await client.channels.fetch(process.env.POST_DAY_CHANNEL_ID)) as TextChannel
  const { guild } = postDayChannel

  const scheduledEvent = await guild.scheduledEvents.fetch(process.env.POST_DAY_EVENT_ID)

  print("postDayChannel: ", postDayChannel)

  print(`\n\n\nPost Day is ${isFriday ? 'starting!' : 'ending...'}\n\n\n`)
  
  await postDayChannel.permissionOverwrites.set([{
    id: postDayChannel.guild.roles.everyone,

    // Event Start! - Allow on first Friday of the Month
    ...(isFriday && {allow: PermissionFlagsBits.SendMessages}),
    
    // Event End... - Deny on first Saturday of the Month
    ...(!isFriday && {deny: PermissionFlagsBits.SendMessages}),

  }], `Post Day ${isFriday ? 'Start!' : 'End...'}`)

  await postDayChannel.send(isFriday ? MSG_TEMPLATE : "# ✨ Post Day has concluded, see you all next month!")

  await scheduledEvent.setStatus(isFriday ? GuildScheduledEventStatus.Active : GuildScheduledEventStatus.Completed)
}