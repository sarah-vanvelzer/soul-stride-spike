import { DatabaseSync } from 'node:sqlite';

export const db = new DatabaseSync('soul-stride.db'); 

db.exec(`
    CREATE TABLE IF NOT EXISTS runs (
    activity_id INTEGER PRIMARY KEY,
    start_time TEXT,
    distance_m REAL,
    duration_s REAL,
    average_hr INTEGER,
    max_hr INTEGER,
    elevation_gain_m REAL,
    hr_in_zone_1_s REAL,
    hr_in_zone_2_s REAL,
    hr_in_zone_3_s REAL,
    hr_in_zone_4_s REAL,
    hr_in_zone_5_s REAL,
    training_effect TEXT,
    difference_body_battery INTEGER,
    avg_cadence_spm REAL
    )
`)

console.log('Table ready');