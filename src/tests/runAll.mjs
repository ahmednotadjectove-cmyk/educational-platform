import { testAuth } from './auth.test.mjs';
import { testRBAC } from './rbac.test.mjs';
import { testFileSecurity } from './fileSecurity.test.mjs';
import { testCourseAndFolder } from './courseFolder.test.mjs';
import { testGoogleDriveIntegration } from './googleDrive.test.mjs';
import { testUploadPipeline } from './uploadPipeline.test.mjs';

async function runAll() {
  console.log('\n======================================================');
  console.log('    ENG. AHMED ABMAQSOUD - AUTOMATED TEST SUITE');
  console.log('======================================================\n');

  let passed = 0;
  let failed = 0;

  const suites = [
    { name: 'Authentication & Password Security', fn: testAuth },
    { name: 'Role-Based Access Control (RBAC)', fn: testRBAC },
    { name: 'File Security & Validation', fn: testFileSecurity },
    { name: 'Course, Folder & Cascade Management', fn: testCourseAndFolder },
    { name: 'Google Drive Integration & Resilience', fn: testGoogleDriveIntegration },
    { name: 'End-to-End Upload & Ingestion Pipeline', fn: testUploadPipeline },
  ];

  for (const suite of suites) {
    try {
      await suite.fn();
      console.log(`PASS: ${suite.name}\n`);
      passed++;
    } catch (err) {
      console.error(`FAIL: ${suite.name}`);
      console.error(err);
      failed++;
    }
  }

  console.log('======================================================');
  console.log(`TEST SUMMARY: ${passed} Passed, ${failed} Failed`);
  console.log('======================================================\n');

  if (failed > 0) {
    process.exit(1);
  }
}

runAll();
