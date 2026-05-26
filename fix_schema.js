const fs = require('fs');
const content = fs.readFileSync('prisma/schema.prisma', 'utf8');
const lines = content.split('\n');
fs.writeFileSync('prisma/schema.prisma', lines.slice(0, 340).join('\n') + '\n');
console.log('Fixed schema.prisma');
