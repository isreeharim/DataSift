import dns from 'node:dns';
dns.setDefaultResultOrder('ipv4first');
dns.setServers(['8.8.8.8', '8.8.4.4']);

import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import path from 'path';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '.env') });

// ── inline models ──────────────────────────────────────────────────────────────
const requestConfigSchema = new mongoose.Schema(
  {
    url: { type: String, default: '' },
    method: { type: String, enum: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'], default: 'GET' },
    headers: { type: [{ key: String, value: String, enabled: Boolean }], default: [] },
    params:  { type: [{ key: String, value: String, enabled: Boolean }], default: [] },
    auth: {
      type:       { type: String, enum: ['none','bearer','apikey','basic'], default: 'none' },
      token:      String,
      apiKeyName: String,
      apiKeyValue:String,
      apiKeyIn:   { type: String, enum: ['header','query'], default: 'header' },
      username:   String,
      password:   String,
    },
    body: { type: String, default: '' },
  },
  { _id: false }
);

const User = mongoose.model('User', new mongoose.Schema(
  {
    name:         { type: String, required: true, trim: true, maxlength: 80 },
    email:        { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    settings:     {
      theme:        { type: String, enum: ['light','dark','system'], default: 'dark' },
      language:     { type: String, default: 'en' },
      apiTimeoutMs: { type: Number, default: 15000 },
    },
  },
  { timestamps: true }
));

const HistoryEntry = mongoose.model('HistoryEntry', new mongoose.Schema(
  {
    owner:         { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    url:           { type: String, required: true },
    method:        { type: String, required: true },
    status:        { type: Number, default: 0 },
    statusText:    { type: String, default: '' },
    ok:            { type: Boolean, default: false },
    timeMs:        { type: Number, default: 0 },
    sizeBytes:     { type: Number, default: 0 },
    error:         { type: String, default: '' },
    favorite:      { type: Boolean, default: false },
    requestConfig: { type: requestConfigSchema, default: () => ({}) },
  },
  { timestamps: true }
));

const Template = mongoose.model('Template', new mongoose.Schema(
  {
    owner:          { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    name:           { type: String, required: true, trim: true, maxlength: 120 },
    description:    { type: String, default: '', maxlength: 500 },
    selectedFields: { type: [String], default: [] },
    renames:        { type: Map, of: String, default: {} },
    flatten:        { mode: { type: String, enum: ['none','dot','shallow'], default: 'none' } },
    exportType:     { type: String, enum: ['json','csv','xml','excel'], default: 'json' },
    requestConfig:  { type: requestConfigSchema, default: () => ({}) },
  },
  { timestamps: true }
));

const ExportRecord = mongoose.model('ExportRecord', new mongoose.Schema(
  {
    owner:      { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    exportType: { type: String, enum: ['json','csv','xml','excel'], default: 'json' },
    rowCount:   { type: Number, default: 0 },
    sizeBytes:  { type: Number, default: 0 },
  },
  { timestamps: true }
));

// ── helpers ────────────────────────────────────────────────────────────────────
const ago = (days, hours = 0) => {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(d.getHours() - hours);
  return d;
};

// ── seed ───────────────────────────────────────────────────────────────────────
async function seed() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('Connected to MongoDB');

  // 1. Demo user
  const email = 'demo@datasift.dev';
  await User.deleteOne({ email });
  const salt = await bcrypt.genSalt(10);
  const passwordHash = await bcrypt.hash('Demo@1234', salt);
  const user = await User.create({
    name: 'Demo User', email, passwordHash,
    settings: { theme: 'dark', language: 'en', apiTimeoutMs: 15000 },
  });
  console.log('Demo user created: ' + email + '  password: Demo@1234');

  // 2. History entries
  const historyData = [
    { url: 'https://jsonplaceholder.typicode.com/users', method: 'GET', status: 200, statusText: 'OK', ok: true, timeMs: 182, sizeBytes: 5312, favorite: true, requestConfig: { url: 'https://jsonplaceholder.typicode.com/users', method: 'GET', auth: { type: 'none' } }, createdAt: ago(0, 1) },
    { url: 'https://jsonplaceholder.typicode.com/posts', method: 'GET', status: 200, statusText: 'OK', ok: true, timeMs: 210, sizeBytes: 27340, favorite: false, requestConfig: { url: 'https://jsonplaceholder.typicode.com/posts', method: 'GET', params: [{ key: '_limit', value: '10', enabled: true }], auth: { type: 'none' } }, createdAt: ago(0, 3) },
    { url: 'https://api.github.com/repos/facebook/react', method: 'GET', status: 200, statusText: 'OK', ok: true, timeMs: 543, sizeBytes: 8192, favorite: true, requestConfig: { url: 'https://api.github.com/repos/facebook/react', method: 'GET', headers: [{ key: 'Accept', value: 'application/vnd.github+json', enabled: true }], auth: { type: 'none' } }, createdAt: ago(1) },
    { url: 'https://api.openweathermap.org/data/2.5/weather', method: 'GET', status: 401, statusText: 'Unauthorized', ok: false, timeMs: 95, sizeBytes: 214, error: 'Invalid API key', requestConfig: { url: 'https://api.openweathermap.org/data/2.5/weather', method: 'GET', params: [{ key: 'q', value: 'London', enabled: true }], auth: { type: 'none' } }, createdAt: ago(2) },
    { url: 'https://jsonplaceholder.typicode.com/posts', method: 'POST', status: 201, statusText: 'Created', ok: true, timeMs: 320, sizeBytes: 512, requestConfig: { url: 'https://jsonplaceholder.typicode.com/posts', method: 'POST', headers: [{ key: 'Content-Type', value: 'application/json', enabled: true }], body: '{"title":"Test Post","body":"Hello from DataSift","userId":1}', auth: { type: 'none' } }, createdAt: ago(2, 5) },
    { url: 'https://restcountries.com/v3.1/all', method: 'GET', status: 200, statusText: 'OK', ok: true, timeMs: 1240, sizeBytes: 614400, favorite: false, requestConfig: { url: 'https://restcountries.com/v3.1/all', method: 'GET', params: [{ key: 'fields', value: 'name,capital,population,region', enabled: true }], auth: { type: 'none' } }, createdAt: ago(3) },
    { url: 'https://jsonplaceholder.typicode.com/users/99', method: 'GET', status: 404, statusText: 'Not Found', ok: false, timeMs: 145, sizeBytes: 2, error: 'Resource not found', requestConfig: { url: 'https://jsonplaceholder.typicode.com/users/99', method: 'GET', auth: { type: 'none' } }, createdAt: ago(4) },
    { url: 'https://api.coindesk.com/v1/bpi/currentprice.json', method: 'GET', status: 200, statusText: 'OK', ok: true, timeMs: 388, sizeBytes: 724, favorite: true, requestConfig: { url: 'https://api.coindesk.com/v1/bpi/currentprice.json', method: 'GET', auth: { type: 'none' } }, createdAt: ago(5) },
    { url: 'https://jsonplaceholder.typicode.com/todos', method: 'GET', status: 200, statusText: 'OK', ok: true, timeMs: 175, sizeBytes: 18400, requestConfig: { url: 'https://jsonplaceholder.typicode.com/todos', method: 'GET', params: [{ key: 'userId', value: '1', enabled: true }], auth: { type: 'none' } }, createdAt: ago(6) },
    { url: 'https://jsonplaceholder.typicode.com/comments', method: 'GET', status: 200, statusText: 'OK', ok: true, timeMs: 260, sizeBytes: 49100, requestConfig: { url: 'https://jsonplaceholder.typicode.com/comments', method: 'GET', auth: { type: 'none' } }, createdAt: ago(7) },
  ];

  await HistoryEntry.deleteMany({ owner: user._id });
  for (const h of historyData) {
    const entry = new HistoryEntry({ owner: user._id, ...h });
    entry.createdAt = h.createdAt;
    await entry.save();
  }
  console.log(historyData.length + ' history entries created');

  // 3. Templates
  await Template.deleteMany({ owner: user._id });
  await Template.insertMany([
    { owner: user._id, name: 'GitHub Repo Info', description: 'Extract key stats from any GitHub repository endpoint.', selectedFields: ['name','full_name','description','stargazers_count','forks_count','open_issues_count','language','html_url'], renames: new Map([['stargazers_count','stars'],['forks_count','forks'],['open_issues_count','open_issues']]), flatten: { mode: 'none' }, exportType: 'json', requestConfig: { url: 'https://api.github.com/repos/facebook/react', method: 'GET', headers: [{ key: 'Accept', value: 'application/vnd.github+json', enabled: true }], auth: { type: 'none' } } },
    { owner: user._id, name: 'JSONPlaceholder Users', description: 'Fetch user list and extract name, email and city.', selectedFields: ['id','name','email','phone','address.city','company.name'], renames: new Map([['phone','mobile']]), flatten: { mode: 'dot' }, exportType: 'csv', requestConfig: { url: 'https://jsonplaceholder.typicode.com/users', method: 'GET', auth: { type: 'none' } } },
    { owner: user._id, name: 'Bitcoin Price', description: 'Pull live BTC price in USD, GBP and EUR from CoinDesk.', selectedFields: ['bpi.USD.rate','bpi.GBP.rate','bpi.EUR.rate','time.updated'], renames: new Map(), flatten: { mode: 'shallow' }, exportType: 'json', requestConfig: { url: 'https://api.coindesk.com/v1/bpi/currentprice.json', method: 'GET', auth: { type: 'none' } } },
    { owner: user._id, name: 'Country Data Extractor', description: 'Extract name, capital, population and region for all countries.', selectedFields: ['name.common','capital','population','region','subregion','flags.png'], renames: new Map([['population','pop']]), flatten: { mode: 'dot' }, exportType: 'csv', requestConfig: { url: 'https://restcountries.com/v3.1/all', method: 'GET', params: [{ key: 'fields', value: 'name,capital,population,region,subregion,flags', enabled: true }], auth: { type: 'none' } } },
  ]);
  console.log('4 templates created');

  // 4. Export records
  await ExportRecord.deleteMany({ owner: user._id });
  const exports = [
    { exportType: 'json', rowCount: 10,  sizeBytes: 5312,   createdAt: ago(0, 2) },
    { exportType: 'csv',  rowCount: 10,  sizeBytes: 1024,   createdAt: ago(1) },
    { exportType: 'json', rowCount: 250, sizeBytes: 614400, createdAt: ago(3) },
    { exportType: 'csv',  rowCount: 100, sizeBytes: 8200,   createdAt: ago(5) },
    { exportType: 'json', rowCount: 1,   sizeBytes: 724,    createdAt: ago(5, 2) },
  ];
  for (const e of exports) {
    const rec = new ExportRecord({ owner: user._id, ...e });
    rec.createdAt = e.createdAt;
    await rec.save();
  }
  console.log('5 export records created');

  console.log('\n=== SEED COMPLETE ===');
  console.log('Email    : demo@datasift.dev');
  console.log('Password : Demo@1234');
  console.log('====================');

  await mongoose.disconnect();
  process.exit(0);
}

seed().catch(err => {
  console.error('Seed failed:', err);
  process.exit(1);
});
