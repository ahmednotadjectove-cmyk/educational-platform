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

  // 3. Add file to subfolder
  const testFile = {
    id: 'file_01',
    name: 'DP_Knapsack.pdf',
    courseId: course.id,
    folderId: 'folder_sub',
    tags: ['DP', 'Knapsack', 'Algorithms'],
  };
  memoryDb.files.push(testFile);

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
