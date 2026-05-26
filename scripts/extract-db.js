const fs = require('fs');
const zlib = require('zlib');
const path = require('path');

const sourcePath = 'c:\\Users\\Admin\\Desktop\\Site anytime\\site completo\\www\\vhosts\\suporte.sql.gz';
const destPath = path.join(__dirname, '..', 'prisma', 'legacy_data', 'suporte.sql');

async function extractDb() {
  console.log('Extracting legacy database dump...');
  
  const destDir = path.dirname(destPath);
  if (!fs.existsSync(destDir)) {
    fs.mkdirSync(destDir, { recursive: true });
  }

  const readStream = fs.createReadStream(sourcePath);
  const writeStream = fs.createWriteStream(destPath);
  const unzip = zlib.createGunzip();

  readStream.pipe(unzip).pipe(writeStream);

  writeStream.on('finish', () => {
    console.log(`Database successfully extracted to: ${destPath}`);
  });

  readStream.on('error', (err) => console.error('Error reading:', err));
  writeStream.on('error', (err) => console.error('Error writing:', err));
}

extractDb();
