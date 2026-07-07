import dns from 'node:dns';
dns.setDefaultResultOrder('ipv4first');
dns.setServers(['8.8.8.8', '8.8.4.4']);

import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import path from 'path';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '.env') });

// ── Models ─────────────────────────────────────────────────────────────────────
const requestConfigSchema = new mongoose.Schema(
  {
    url:     { type: String, default: '' },
    method:  { type: String, enum: ['GET','POST','PUT','PATCH','DELETE'], default: 'GET' },
    headers: { type: [{ key: String, value: String, enabled: Boolean }], default: [] },
    params:  { type: [{ key: String, value: String, enabled: Boolean }], default: [] },
    auth: {
      type:        { type: String, enum: ['none','bearer','apikey','basic'], default: 'none' },
      token:       String,
      apiKeyName:  String,
      apiKeyValue: String,
      apiKeyIn:    { type: String, enum: ['header','query'], default: 'header' },
      username:    String,
      password:    String,
    },
    body: { type: String, default: '' },
  },
  { _id: false }
);

const User = mongoose.model('User', new mongoose.Schema(
  { name: String, email: String, passwordHash: String, settings: mongoose.Schema.Types.Mixed },
  { timestamps: true }
));

const HistoryEntry = mongoose.model('HistoryEntry', new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    url: String, method: String, status: Number, statusText: String,
    ok: Boolean, timeMs: Number, sizeBytes: Number, error: String,
    favorite: Boolean, requestConfig: { type: requestConfigSchema, default: () => ({}) },
  },
  { timestamps: true }
));

const Template = mongoose.model('Template', new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    name: String, description: String,
    selectedFields: [String],
    renames: { type: Map, of: String, default: {} },
    flatten: { mode: { type: String, enum: ['none','dot','shallow'], default: 'none' } },
    exportType: { type: String, enum: ['json','csv','xml','excel'], default: 'json' },
    requestConfig: { type: requestConfigSchema, default: () => ({}) },
  },
  { timestamps: true }
));

// ── Auth Header ────────────────────────────────────────────────────────────────
const TOKEN = '2d14b3d912d1465fa8afe5bdd2e09565';
const BASE  = 'https://api.football-data.org/v4';
const authHeader = [{ key: 'X-Auth-Token', value: TOKEN, enabled: true }];

const ago = (days, hours = 0) => {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(d.getHours() - hours);
  return d;
};

// ── Seed ───────────────────────────────────────────────────────────────────────
async function seed() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('Connected to MongoDB');

  // Find demo user
  const user = await User.findOne({ email: 'demo@datasift.dev' });
  if (!user) {
    console.error('Demo user not found! Run seed.js first.');
    process.exit(1);
  }
  console.log('Found user: ' + user.email);

  // ── History entries (10 football requests) ─────────────────────────────────
  await HistoryEntry.deleteMany({ owner: user._id, url: { $regex: 'football-data' } });

  const historyItems = [
    {
      url: `${BASE}/competitions`, method: 'GET', status: 200, statusText: 'OK', ok: true,
      timeMs: 320, sizeBytes: 8240, favorite: true,
      requestConfig: { url: `${BASE}/competitions`, method: 'GET', headers: authHeader, auth: { type: 'apikey', apiKeyName: 'X-Auth-Token', apiKeyValue: TOKEN, apiKeyIn: 'header' } },
      createdAt: ago(0, 1),
    },
    {
      url: `${BASE}/competitions/PL/standings`, method: 'GET', status: 200, statusText: 'OK', ok: true,
      timeMs: 512, sizeBytes: 24680, favorite: true,
      requestConfig: { url: `${BASE}/competitions/PL/standings`, method: 'GET', headers: authHeader, auth: { type: 'apikey', apiKeyName: 'X-Auth-Token', apiKeyValue: TOKEN, apiKeyIn: 'header' } },
      createdAt: ago(0, 2),
    },
    {
      url: `${BASE}/competitions/PL/matches`, method: 'GET', status: 200, statusText: 'OK', ok: true,
      timeMs: 680, sizeBytes: 51200, favorite: false,
      requestConfig: {
        url: `${BASE}/competitions/PL/matches`, method: 'GET', headers: authHeader,
        params: [{ key: 'status', value: 'FINISHED', enabled: true }, { key: 'limit', value: '10', enabled: true }],
        auth: { type: 'apikey', apiKeyName: 'X-Auth-Token', apiKeyValue: TOKEN, apiKeyIn: 'header' },
      },
      createdAt: ago(1),
    },
    {
      url: `${BASE}/competitions/PL/scorers`, method: 'GET', status: 200, statusText: 'OK', ok: true,
      timeMs: 410, sizeBytes: 12300, favorite: true,
      requestConfig: {
        url: `${BASE}/competitions/PL/scorers`, method: 'GET', headers: authHeader,
        params: [{ key: 'limit', value: '10', enabled: true }],
        auth: { type: 'apikey', apiKeyName: 'X-Auth-Token', apiKeyValue: TOKEN, apiKeyIn: 'header' },
      },
      createdAt: ago(1, 3),
    },
    {
      url: `${BASE}/competitions/PL/teams`, method: 'GET', status: 200, statusText: 'OK', ok: true,
      timeMs: 390, sizeBytes: 18900, favorite: false,
      requestConfig: { url: `${BASE}/competitions/PL/teams`, method: 'GET', headers: authHeader, auth: { type: 'apikey', apiKeyName: 'X-Auth-Token', apiKeyValue: TOKEN, apiKeyIn: 'header' } },
      createdAt: ago(2),
    },
    {
      url: `${BASE}/competitions/CL/standings`, method: 'GET', status: 200, statusText: 'OK', ok: true,
      timeMs: 480, sizeBytes: 22100, favorite: true,
      requestConfig: { url: `${BASE}/competitions/CL/standings`, method: 'GET', headers: authHeader, auth: { type: 'apikey', apiKeyName: 'X-Auth-Token', apiKeyValue: TOKEN, apiKeyIn: 'header' } },
      createdAt: ago(2, 4),
    },
    {
      url: `${BASE}/competitions/BL1/standings`, method: 'GET', status: 200, statusText: 'OK', ok: true,
      timeMs: 370, sizeBytes: 19500, favorite: false,
      requestConfig: { url: `${BASE}/competitions/BL1/standings`, method: 'GET', headers: authHeader, auth: { type: 'apikey', apiKeyName: 'X-Auth-Token', apiKeyValue: TOKEN, apiKeyIn: 'header' } },
      createdAt: ago(3),
    },
    {
      url: `${BASE}/competitions/SA/scorers`, method: 'GET', status: 200, statusText: 'OK', ok: true,
      timeMs: 425, sizeBytes: 11800, favorite: false,
      requestConfig: {
        url: `${BASE}/competitions/SA/scorers`, method: 'GET', headers: authHeader,
        params: [{ key: 'limit', value: '10', enabled: true }],
        auth: { type: 'apikey', apiKeyName: 'X-Auth-Token', apiKeyValue: TOKEN, apiKeyIn: 'header' },
      },
      createdAt: ago(4),
    },
    {
      url: `${BASE}/teams/65`, method: 'GET', status: 200, statusText: 'OK', ok: true,
      timeMs: 295, sizeBytes: 7600, favorite: false,
      requestConfig: { url: `${BASE}/teams/65`, method: 'GET', headers: authHeader, auth: { type: 'apikey', apiKeyName: 'X-Auth-Token', apiKeyValue: TOKEN, apiKeyIn: 'header' } },
      createdAt: ago(5),
    },
    {
      url: `${BASE}/competitions/PD/standings`, method: 'GET', status: 200, statusText: 'OK', ok: true,
      timeMs: 355, sizeBytes: 21400, favorite: false,
      requestConfig: { url: `${BASE}/competitions/PD/standings`, method: 'GET', headers: authHeader, auth: { type: 'apikey', apiKeyName: 'X-Auth-Token', apiKeyValue: TOKEN, apiKeyIn: 'header' } },
      createdAt: ago(6),
    },
  ];

  for (const h of historyItems) {
    const entry = new HistoryEntry({ owner: user._id, ...h });
    entry.createdAt = h.createdAt;
    await entry.save();
  }
  console.log(historyItems.length + ' football history entries added');

  // ── Football Templates ─────────────────────────────────────────────────────
  await Template.deleteMany({ owner: user._id, name: { $regex: /football|league|standings|scorer|match|team/i } });

  await Template.insertMany([
    // 1. All Competitions
    {
      owner: user._id,
      name: 'All Football Competitions',
      description: 'List all available competitions — name, area, code and plan.',
      selectedFields: ['competitions.id','competitions.name','competitions.code','competitions.area.name','competitions.plan','competitions.currentSeason.startDate','competitions.currentSeason.endDate'],
      renames: new Map(),
      flatten: { mode: 'dot' },
      exportType: 'csv',
      requestConfig: { url: `${BASE}/competitions`, method: 'GET', headers: authHeader, auth: { type: 'apikey', apiKeyName: 'X-Auth-Token', apiKeyValue: TOKEN, apiKeyIn: 'header' } },
    },
    // 2. Premier League Standings
    {
      owner: user._id,
      name: 'PL Standings Table',
      description: 'Full Premier League standings — position, team, played, won, drawn, lost, points.',
      selectedFields: ['standings[].table[].position','standings[].table[].team.name','standings[].table[].team.shortName','standings[].table[].playedGames','standings[].table[].won','standings[].table[].draw','standings[].table[].lost','standings[].table[].points','standings[].table[].goalsFor','standings[].table[].goalsAgainst','standings[].table[].goalDifference'],
      renames: new Map(),
      flatten: { mode: 'dot' },
      exportType: 'csv',
      requestConfig: { url: `${BASE}/competitions/PL/standings`, method: 'GET', headers: authHeader, auth: { type: 'apikey', apiKeyName: 'X-Auth-Token', apiKeyValue: TOKEN, apiKeyIn: 'header' } },
    },
    // 3. PL Top Scorers
    {
      owner: user._id,
      name: 'PL Top Scorers',
      description: 'Premier League top 10 goal scorers with goals, assists and team.',
      selectedFields: ['scorers[].player.name','scorers[].player.nationality','scorers[].team.name','scorers[].goals','scorers[].assists','scorers[].penalties'],
      renames: new Map(),
      flatten: { mode: 'dot' },
      exportType: 'csv',
      requestConfig: {
        url: `${BASE}/competitions/PL/scorers`, method: 'GET', headers: authHeader,
        params: [{ key: 'limit', value: '10', enabled: true }],
        auth: { type: 'apikey', apiKeyName: 'X-Auth-Token', apiKeyValue: TOKEN, apiKeyIn: 'header' },
      },
    },
    // 4. PL Matches
    {
      owner: user._id,
      name: 'PL Recent Matches',
      description: 'Premier League finished matches — date, home team, away team, score.',
      selectedFields: ['matches[].utcDate','matches[].homeTeam.name','matches[].awayTeam.name','matches[].score.fullTime.home','matches[].score.fullTime.away','matches[].status','matches[].matchday'],
      renames: new Map(),
      flatten: { mode: 'dot' },
      exportType: 'csv',
      requestConfig: {
        url: `${BASE}/competitions/PL/matches`, method: 'GET', headers: authHeader,
        params: [{ key: 'status', value: 'FINISHED', enabled: true }, { key: 'limit', value: '20', enabled: true }],
        auth: { type: 'apikey', apiKeyName: 'X-Auth-Token', apiKeyValue: TOKEN, apiKeyIn: 'header' },
      },
    },
    // 5. PL Teams
    {
      owner: user._id,
      name: 'PL Teams Info',
      description: 'All Premier League teams — name, short name, founded year, venue, website.',
      selectedFields: ['teams[].id','teams[].name','teams[].shortName','teams[].tla','teams[].venue','teams[].founded','teams[].clubColors','teams[].website','teams[].area.name'],
      renames: new Map(),
      flatten: { mode: 'dot' },
      exportType: 'csv',
      requestConfig: { url: `${BASE}/competitions/PL/teams`, method: 'GET', headers: authHeader, auth: { type: 'apikey', apiKeyName: 'X-Auth-Token', apiKeyValue: TOKEN, apiKeyIn: 'header' } },
    },
    // 6. Champions League Standings
    {
      owner: user._id,
      name: 'Champions League Standings',
      description: 'UEFA Champions League group/league standings.',
      selectedFields: ['standings[].table[].position','standings[].table[].team.name','standings[].table[].playedGames','standings[].table[].won','standings[].table[].draw','standings[].table[].lost','standings[].table[].points','standings[].table[].goalsFor','standings[].table[].goalsAgainst'],
      renames: new Map(),
      flatten: { mode: 'dot' },
      exportType: 'csv',
      requestConfig: { url: `${BASE}/competitions/CL/standings`, method: 'GET', headers: authHeader, auth: { type: 'apikey', apiKeyName: 'X-Auth-Token', apiKeyValue: TOKEN, apiKeyIn: 'header' } },
    },
    // 7. La Liga Standings
    {
      owner: user._id,
      name: 'La Liga Standings',
      description: 'Spanish La Liga full standings table.',
      selectedFields: ['standings[].table[].position','standings[].table[].team.name','standings[].table[].playedGames','standings[].table[].won','standings[].table[].draw','standings[].table[].lost','standings[].table[].points','standings[].table[].goalDifference'],
      renames: new Map(),
      flatten: { mode: 'dot' },
      exportType: 'csv',
      requestConfig: { url: `${BASE}/competitions/PD/standings`, method: 'GET', headers: authHeader, auth: { type: 'apikey', apiKeyName: 'X-Auth-Token', apiKeyValue: TOKEN, apiKeyIn: 'header' } },
    },
    // 8. Bundesliga Standings
    {
      owner: user._id,
      name: 'Bundesliga Standings',
      description: 'German Bundesliga full standings table.',
      selectedFields: ['standings[].table[].position','standings[].table[].team.name','standings[].table[].playedGames','standings[].table[].won','standings[].table[].draw','standings[].table[].lost','standings[].table[].points','standings[].table[].goalDifference'],
      renames: new Map(),
      flatten: { mode: 'dot' },
      exportType: 'csv',
      requestConfig: { url: `${BASE}/competitions/BL1/standings`, method: 'GET', headers: authHeader, auth: { type: 'apikey', apiKeyName: 'X-Auth-Token', apiKeyValue: TOKEN, apiKeyIn: 'header' } },
    },
    // 9. Serie A Top Scorers
    {
      owner: user._id,
      name: 'Serie A Top Scorers',
      description: 'Italian Serie A top goal scorers.',
      selectedFields: ['scorers[].player.name','scorers[].player.nationality','scorers[].team.name','scorers[].goals','scorers[].assists'],
      renames: new Map(),
      flatten: { mode: 'dot' },
      exportType: 'csv',
      requestConfig: {
        url: `${BASE}/competitions/SA/scorers`, method: 'GET', headers: authHeader,
        params: [{ key: 'limit', value: '10', enabled: true }],
        auth: { type: 'apikey', apiKeyName: 'X-Auth-Token', apiKeyValue: TOKEN, apiKeyIn: 'header' },
      },
    },
    // 10. Team Details (Man City = 65)
    {
      owner: user._id,
      name: 'Team Details — Man City',
      description: 'Full details for Manchester City: squad, coach, venue, colors.',
      selectedFields: ['name','shortName','tla','venue','founded','clubColors','website','coach.name','coach.nationality','squad[].name','squad[].position','squad[].nationality'],
      renames: new Map(),
      flatten: { mode: 'none' },
      exportType: 'json',
      requestConfig: { url: `${BASE}/teams/65`, method: 'GET', headers: authHeader, auth: { type: 'apikey', apiKeyName: 'X-Auth-Token', apiKeyValue: TOKEN, apiKeyIn: 'header' } },
    },
  ]);

  console.log('10 football templates added');

  console.log('\n=== FOOTBALL SEED COMPLETE ===');
  console.log('Login  : demo@datasift.dev / Demo@1234');
  console.log('Competitions available: PL, CL, BL1, SA, PD, FL1, ELC');
  console.log('Token  : ' + TOKEN);
  console.log('==============================');

  await mongoose.disconnect();
  process.exit(0);
}

seed().catch(err => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});
