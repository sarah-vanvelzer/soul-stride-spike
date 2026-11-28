import { db } from './db.mjs';

const recentRuns = db.prepare(
        'SELECT * FROM runs ORDER BY start_time DESC LIMIT 5'
    ).all();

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

const plannedRun = { type: 'tempo', distance_km: 8, notes: '3 km at tempo pace' };

const checkIn = { feeling: 4, sleep_hours: 7, minutes_available: 45, note: 'legs heavy' };

const briefing = { friendlyRuns, plannedRun, checkIn };

console.log(JSON.stringify(briefing, null, 2));