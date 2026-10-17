import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

const DB_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DB_DIR, 'nexora_store.json');

function hashPassword(password) {
  const salt = 'e0d3a95bf29b4df188a1835bc451b69d';
  const hash = crypto.pbkdf2Sync(password, salt, 1000, 64, 'sha512').toString('hex');
  return { hash, salt };
}

const { hash, salt } = hashPassword('admin123');

const cleanData = {
  version: 2,
  users: [
    {
      id: 'user_admin_ahmed',
      name: 'Eng. Ahmed Abmaqsoud',
      username: 'admin',
      email: 'admin@abmaqsoud.com',
      passwordHash: hash,
      passwordSalt: salt,
      role: 'admin',
      department: 'Platform Director',
      avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
      createdAt: new Date().toISOString(),
    },
  ],
  courses: [],
  folders: [],
  files: [],
  enrollments: [],
  auditLogs: [],
  googleDriveSettings: {
    connected: false,
  },
};

if (!fs.existsSync(DB_DIR)) {
  fs.mkdirSync(DB_DIR, { recursive: true });
}

fs.writeFileSync(DB_FILE, JSON.stringify(cleanData, null, 2), 'utf8');
console.log('✓ Database initialized cleanly with Eng. Ahmed Abmaqsoud (Admin) and ZERO dummy data.');
