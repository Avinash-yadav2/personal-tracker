// Creates .env.local by asking two questions.
import { createInterface } from 'node:readline/promises';
import { randomBytes } from 'node:crypto';
import { existsSync, writeFileSync } from 'node:fs';
const rl = createInterface({ input: process.stdin, output: process.stdout });
if (existsSync('.env.local') && !/^y/i.test(await rl.question('.env.local already exists. Replace it? (y/N) '))) { console.log('Kept your file.'); process.exit(0); }
let uri = '', pass = '';
while (!/^mongodb(\+srv)?:\/\//.test(uri)) uri = (await rl.question('Paste your MongoDB connection string (starts with mongodb): ')).trim();
if (/<.*password.*>/i.test(uri)) uri = uri.replace(/<[^>]*password[^>]*>/i, encodeURIComponent((await rl.question('Your MongoDB database user password: ')).trim()));
while (pass.length < 8) pass = (await rl.question('Choose a password to open Heft (8 or more characters): ')).trim();
const q = v => `'${v.replaceAll('\\', '\\\\').replaceAll("'", "\\'")}'`;
if (pass.includes("'") || /[$\\]/.test(pass)) { console.log("Please avoid the characters ' $ and \\ in the password, then run this again."); process.exit(1); }
writeFileSync('.env.local', `MONGODB_URI=${q(uri).replaceAll('$', '\\$')}\nMONGODB_DB=heft\nAPP_PASSWORD=${q(pass)}\nAUTH_SECRET=${randomBytes(32).toString('hex')}\n`, { mode: 0o600 });
console.log('\nSaved .env.local. Now run:  npm run dev\nThen open http://localhost:3000');
rl.close();
