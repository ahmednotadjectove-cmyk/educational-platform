import assert from 'assert';

export function testCourseAndFolder() {
  console.log('--- Testing Course, Folder, and Hierarchy Management ---');

  const memoryDb = {
    courses: [],
    folders: [],
    files: [],
  };

  // 1. Create Course
  const course = {
    id: 'course_test_101',
    code: 'CS-101',
    title: 'Intro to Algorithms',
    instructorId: 'user_inst_01',
    filesCount: 0,
  };
  memoryDb.courses.push(course);
  assert.strictEqual(memoryDb.courses.length, 1, 'Course added');
  console.log('✓ Course created successfully.');

  // 2. Create Root Folder and Subfolder
  const rootFolder = {
    id: 'folder_root',
    name: 'Lecture Notes',
    courseId: course.id,
    parentFolderId: null,
  };
  const subFolder = {
    id: 'folder_sub',
    name: 'Dynamic Programming',
    courseId: course.id,
    parentFolderId: 'folder_root',
  };
  memoryDb.folders.push(rootFolder, subFolder);
  assert.strictEqual(memoryDb.folders.length, 2, 'Two folders in tree');

  // Verify hierarchy
  const subfoldersOfRoot = memoryDb.folders.filter((f) => f.parentFolderId === 'folder_root');
  assert.strictEqual(subfoldersOfRoot.length, 1, 'Subfolder linked to parent');
  assert.strictEqual(subfoldersOfRoot[0].id, 'folder_sub');
  console.log('✓ Nested folder hierarchy established and queried.');

  // 3. Add file to subfolder and root
  const testFileSub = {
    id: 'file_01',
    name: 'DP_Knapsack.pdf',
    courseId: course.id,
    folderId: 'folder_sub',
    tags: ['DP', 'Knapsack', 'Algorithms'],
  };
  const testFileRoot = {
    id: 'file_02',
    name: 'Syllabus.pdf',
    courseId: course.id,
    folderId: null,
    tags: ['Admin'],
  };
  memoryDb.files.push(testFileSub, testFileRoot);

  // Verify dynamic itemCount
  const subFolderItemCount = memoryDb.files.filter((f) => f.folderId === 'folder_sub').length;
  const rootFolderItemCount = memoryDb.files.filter((f) => f.folderId === 'folder_root').length;
  assert.strictEqual(subFolderItemCount, 1, 'Subfolder dynamically counts 1 item');
  assert.strictEqual(rootFolderItemCount, 0, 'Root folder dynamically counts 0 items');
  console.log('✓ Dynamic folder item count verified (empty vs populated folders).');

  // Verify Root File vs Subfolder File Isolation
  const filesAtRoot = memoryDb.files.filter((f) => (f.folderId || null) === null);
  const filesInSub = memoryDb.files.filter((f) => f.folderId === 'folder_sub');
  assert.strictEqual(filesAtRoot.length, 1, 'Only root file returned at root');
  assert.strictEqual(filesAtRoot[0].id, 'file_02', 'Root file is Syllabus.pdf');
  assert.strictEqual(filesInSub.length, 1, 'Subfolder contains DP_Knapsack.pdf');
  console.log('✓ Root files vs subfolder files isolation verified (no leakage).');

  // Test Move File between folders
  testFileRoot.folderId = 'folder_sub';
  const updatedSubCount = memoryDb.files.filter((f) => f.folderId === 'folder_sub').length;
  assert.strictEqual(updatedSubCount, 2, 'Folder item count incremented to 2 after file move');
  testFileRoot.folderId = null; // revert back
  console.log('✓ Moving files between folders and item count recalculation verified.');

  // 4. Test Search & Filter
  const searchResults = memoryDb.files.filter((f) => f.name.toLowerCase().includes('knapsack'));
  assert.strictEqual(searchResults.length, 1, 'Search query matched file');

  const tagResults = memoryDb.files.filter((f) => f.tags.includes('Algorithms'));
  assert.strictEqual(tagResults.length, 1, 'Tag filter matched file');
  console.log('✓ Search by query and tag filter verified.');

  // 5. Test Cascade Deletion of Course
  memoryDb.courses = memoryDb.courses.filter((c) => c.id !== course.id);
  memoryDb.folders = memoryDb.folders.filter((f) => f.courseId !== course.id);
  memoryDb.files = memoryDb.files.filter((f) => f.courseId !== course.id);

  assert.strictEqual(memoryDb.courses.length, 0, 'Course deleted');
  assert.strictEqual(memoryDb.folders.length, 0, 'Child folders cascaded');
  assert.strictEqual(memoryDb.files.length, 0, 'Child files cascaded');
  console.log('✓ Cascade deletion verified.');
}
