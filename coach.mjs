import { db } from './db.mjs';
import 'dotenv/config';

const api_key = process.env.GEMINI_API_KEY;
const api_url = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent';

const recentRuns = db.prepare(
        'SELECT * FROM runs ORDER BY start_time DESC LIMIT 5'
).all();

const { count: runsLast14Days } = db.prepare(`
    SELECT COUNT(*) AS count FROM runs
    WHERE start_time >= date('now', 'localtime', '-14 days')
`).get()

function formatPace(durationS, distanceM) {
    const secondsPerKm = durationS / (distanceM / 1000);
    const minutes = Math.floor(secondsPerKm / 60);
    const seconds = Math.round(secondsPerKm % 60);
    return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

function round(value, digits = 1) {
    if (value == null) return null;
    return Number(value.toFixed(digits));
}

function toMinutes(seconds) {
    if (seconds == null) return null;
    return round(seconds / 60);
}

const friendlyRuns = recentRuns.map(run => ({
    date: run.start_time,
    distance_km: Number((run.distance_m / 1000).toFixed(2)),
    duration_min: toMinutes(run.duration_s),
    pace_per_km: formatPace(run.duration_s, run.distance_m),
    average_hr: run.average_hr,
    max_hr: run.max_hr,
    elevation_gain_m: round(run.elevation_gain_m, 0),
    hr_in_zone_1_min: toMinutes(run.hr_in_zone_1_s),
    hr_in_zone_2_min: toMinutes(run.hr_in_zone_2_s),
    hr_in_zone_3_min: toMinutes(run.hr_in_zone_3_s),
    hr_in_zone_4_min: toMinutes(run.hr_in_zone_4_s),
    hr_in_zone_5_min: toMinutes(run.hr_in_zone_5_s),
    training_effect: run.training_effect,
    difference_body_battery: run.difference_body_battery,
    avg_cadence_spm: round(run.avg_cadence_spm, 0)
}));

const totalSeconds = recentRuns.reduce((sum, run) => sum + run.duration_s, 0);
const totalKm = recentRuns.reduce((sum, run) => sum + (run.distance_m / 1000), 0);
const avgSecondsPerKm = totalSeconds / totalKm;

const plannedRun = { type: 'tempo', distance_km: 8, notes: '3 km at tempo pace' };
plannedRun.estimated_minutes = Math.round((avgSecondsPerKm * plannedRun.distance_km) / 60);

const checkIn = { feeling: 3, sleep_hours: 8, minutes_available: 100, note: 'feeling fantastic' };

if (checkIn.minutes_available < 15) {
    console.log({
        decision: 'move',
        todays_run: null,
        reason: 'No time for a run today, and that is completely fine',
        still_on_track: true,
        on_track_message: "We'll fit this run in another day this week."
    });
    process.exit(0);
}

const goal = { race: '10K', race_date: '2027-03-15', runs_per_week: 3 };
const today = new Date().toLocaleDateString('en-CA');
const briefing = { today, goal, runsLast14Days, recentRuns: friendlyRuns, plannedRun, checkIn };

const prompt = `
You are Soul Stride, a running coach for busy people (parents, full-time workers, students).
Your job: look at today's planned run, the runner's recent runs and this morning's check-in,
then decide whether to keep, adjust, swap, skip, or move today's run, and explain why in plain language.

CHECK-IN SCALE: feeling is 1-5 (1 = awful, 5 = great). sleep_hours is last night's sleep.
minutes_available is the most time they have today.

HOW TO DECIDE:
- Default to KEEP. Mild tiredness or "heavy legs" alone is normal in training and is not a reason to skip.
  Don't be an excuse machine: if the plan is reasonable, say "do the run".
- ADJUST (same type, easier or shorter) if: feeling is 2, OR sleep is under 6 hours,
  OR minutes_available is less than the planned run needs. If time is short, shorten it but keep the key part
  (e.g. keep the tempo kilometres, cut the warm-up/cool-down).
- SWAP (change hard to easy) if: feeling is 1-2 AND sleep is under 6, OR the last 2 runs were both hard
  (mostly zone 3+) and today is also hard.
- REST only if: the note mentions pain, injury or illness, or feeling is 1.
  For pain or illness, suggest rest and say to see a professional if it continues. Never diagnose.
- todays_run must fit inside minutes_available. Use plannedRun.estimated_minutes
  and the runner's recent pace to check. Never prescribe a run longer than the time they have.
- MOVE if there isn't enough time for a run worth doing today (even shortened).
  Suggest doing it on another day this week. Moving a run is normal, not a failure.
- Only make claims the briefing supports. Don't mention consistency unless you've compared their runs per week to their goal
- Judge consistency ONLY by comparing runsLast14Days to goal.runs_per_week × 2.
  Don't claim consistency the numbers don't show.

TONE:
- Friendly, direct, like a coach who believes in them. Never use guilt.
- Never say "missed", "behind", "failed" or "lose fitness".
- Mention 1-2 specific numbers from their data so they know you actually looked.
- One adjusted or easier day does not put a runner off track. Only say not on track if
  they're consistently running much less than their goal for weeks.

BRIEFING:
${JSON.stringify(briefing, null, 2)}

Reply ONLY with JSON in exactly this shape:
{
  "decision": "keep" | "adjust" | "swap" | "rest" | "move",
  "todays_run": { "type": string, "distance_km": number, "notes": string } or null if rest or move,
  "reason": "1-2 sentences, mentioning a specific number from their data",
  "still_on_track": true | false,
  "on_track_message": "1 short sentence"
}
`;

try {
    const aiResponse = await fetch(api_url, {
        method: 'POST',
        headers: {
            'x-goog-api-key': api_key,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { responseMimeType: 'application/json' }
        })
    })

    if (!aiResponse.ok) {
        console.log('AI request failed', await aiResponse.text())
        process.exit(1)
    }
    
    const data = await aiResponse.json();
    const text = data.candidates[0].content.parts[0].text;
    const result = JSON.parse(text);
    console.log(result);
} catch (error) {
    console.log(`Something went wrong: ${error}`);
}