const fs = require('fs');
const b64 = fs.readFileSync('b64.txt', 'utf8').trim();
const content = `export const ANYTIME_LOGO_B64 = "data:image/png;base64,${b64}";\n`;
fs.writeFileSync('src/lib/logo-b64.ts', content);
console.log('src/lib/logo-b64.ts created successfully');
