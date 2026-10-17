import fs from 'fs';
import path from 'path';

const DB_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DB_DIR, 'nexora_store.json');
const BACKUP_DIR = path.join(DB_DIR, 'backups');

if (!fs.existsSync(DB_FILE)) {
  console.error('Database file does not exist at:', DB_FILE);
  process.exit(1);
}

if (!fs.existsSync(BACKUP_DIR)) {
  fs.mkdirSync(BACKUP_DIR, { recursive: true });
}

const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
const backupFilename = `nexora_backup_${timestamp}.json`;
const destination = path.join(BACKUP_DIR, backupFilename);

fs.copyFileSync(DB_FILE, destination);
const stats = fs.statSync(destination);

console.log(`✓ Backup created successfully!`);
console.log(`  File: ${backupFilename}`);
console.log(`  Path: ${destination}`);
console.log(`  Size: ${(stats.size / 1024).toFixed(2)} KB`);
