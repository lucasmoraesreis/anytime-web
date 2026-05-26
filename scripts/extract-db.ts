import * as fs from 'fs';
import * as zlib from 'zlib';
import * as path from 'path';

const sourcePath = 'c:\\Users\\Admin\\Desktop\\Site anytime\\site completo\\www\\vhosts\\suporte.sql.gz';
const destPath = path.join(__dirname, '..', 'prisma', 'legacy_data', 'suporte.sql');

async function extractDb() {
  console.log('Extracting legacy database dump...');
  
  // Create output directory if it doesn't exist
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
    // Show top 20 lines to peek at the schema quickly
    const stats = fs.statSync(destPath);
    console.log(`Extracted file size: ${(stats.size / 1024 / 1024).toFixed(2)} MB`);
  });

  readStream.on('error', (err) => console.error('Error reading source:', err));
  writeStream.on('error', (err) => console.error('Error writing destination:', err));
}

extractDb();
