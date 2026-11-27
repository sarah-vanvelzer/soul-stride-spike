import 'dotenv/config';

const api_key = process.env.GARMIN_PERSONAL_API_KEY;
const api_url = 'https://personal.connectapi.garmin.com/personalapitoken-service/personal-api/personal-api-key/token';
const runs_url = 'https://personal.connectapi.garmin.com/activitylist-service/activities/search/activities?start=0&limit=5&activityType=running';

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
    console.log(JSON.stringify(activities[0], null, 2))

} catch (error) {
    console.log(`Request failed: ${error}`)
}