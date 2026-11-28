import 'dotenv/config';
import { db } from './db.mjs'

const api_key = process.env.GARMIN_PERSONAL_API_KEY;
const api_url = 'https://personal.connectapi.garmin.com/personalapitoken-service/personal-api/personal-api-key/token';
const runs_url = 'https://personal.connectapi.garmin.com/activitylist-service/activities/search/activities?start=0&limit=20&activityType=running';

if (api_key) {
    console.log('Key exists')
}

try {
    const response = await fetch(api_url, {
        method: 'POST',
        headers: {
            Authorization: `ApiKey ${api_key}`
        },

    })
    console.log(response.status)
    const token = await response.text()

    const runsResponse = await fetch(runs_url, {
        method: 'GET',
        headers: {
            Authorization: `Bearer ${token}`
        },
    })
    console.log(runsResponse.status)
    if (!runsResponse.ok) {
        console.log('Runs request failed:', await runsResponse.text())
        process.exit(1)
    }
    const activities = await runsResponse.json()
    console.log(activities.length)

    const insert = db.prepare(`
        INSERT OR IGNORE INTO runs (activity_id, start_time, distance_m, duration_s, average_hr,
        max_hr, elevation_gain_m, hr_in_zone_1_s, hr_in_zone_2_s, hr_in_zone_3_s, hr_in_zone_4_s,
        hr_in_zone_5_s, training_effect, difference_body_battery, avg_cadence_spm)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    for (const run of activities) {
        insert.run(run.activityId, run.startTimeLocal, run.distance, run.duration, run.averageHR ?? null,
            run.maxHR ?? null, run.elevationGain ?? null, run.hrTimeInZone_1 ?? null, run.hrTimeInZone_2 ?? null,
            run.hrTimeInZone_3 ?? null, run.hrTimeInZone_4 ?? null, run.hrTimeInZone_5 ?? null,
            run.trainingEffectLabel ?? null, run.differenceBodyBattery ?? null, run.averageRunningCadenceInStepsPerMinute ?? null
        )
    }

    const count = db.prepare('SELECT COUNT(*) AS count FROM runs').get();
    console.log('Runs in database:', count.count);

} catch (error) {
    console.log(`Something went wrong: ${error}`)
}