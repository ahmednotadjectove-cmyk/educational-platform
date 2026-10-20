'use client';

import React, { useState, useEffect } from 'react';
import Sidebar from '@/components/layout/Sidebar';
import Topbar from '@/components/layout/Topbar';
import LoginView from '@/components/auth/LoginView';
import AdminDashboard from '@/components/dashboard/AdminDashboard';
import StudentDashboard from '@/components/dashboard/StudentDashboard';
import InstructorDashboard from '@/components/dashboard/InstructorDashboard';
import UserManagementView from '@/components/users/UserManagementView';
import FileCard from '@/components/files/FileCard';
import FolderCard from '@/components/files/FolderCard';
import BreadcrumbNav from '@/components/files/BreadcrumbNav';
import FileUploader from '@/components/files/FileUploader';
import FilePreviewModal from '@/components/files/FilePreviewModal';
import DriveImportModal from '@/components/files/DriveImportModal';
import CreateCourseModal from '@/components/courses/CreateCourseModal';
import CreateFolderModal from '@/components/files/CreateFolderModal';
import MoveFileModal from '@/components/files/MoveFileModal';
import GoogleDriveSyncView from '@/components/drive/GoogleDriveSyncView';
import EmptyState from '@/components/ui/EmptyState';
import { FileCardSkeleton } from '@/components/ui/Skeleton';
import { User, Course, Folder as FolderType, FileItem } from '@/lib/types';
import {
  BookOpen,
  FolderOpen,
  Folder,
  Upload,
  Cloud,
  FolderPlus,
  Plus,
  Filter,
  CheckCircle2,
  ArrowRight,
  Trash2,
} from 'lucide-react';

export default function HomePage() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [currentTab, setCurrentTab] = useState('dashboard');
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Course & File state
  const [courses, setCourses] = useState<(Course & { isEnrolled?: boolean; isInstructor?: boolean })[]>([]);
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [folders, setFolders] = useState<FolderType[]>([]);
  const [selectedFolder, setSelectedFolder] = useState<FolderType | null>(null);
  const [files, setFiles] = useState<FileItem[]>([]);
  const [selectedTag, setSelectedTag] = useState<string | null>(null);

  // Loading
  const [isLoading, setIsLoading] = useState(false);

  // Modals
  const [previewFile, setPreviewFile] = useState<FileItem | null>(null);
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [isDriveImportOpen, setIsDriveImportOpen] = useState(false);
  const [isCreateCourseOpen, setIsCreateCourseOpen] = useState(false);
  const [isCreateFolderOpen, setIsCreateFolderOpen] = useState(false);
  const [fileToMove, setFileToMove] = useState<FileItem | null>(null);

  // Toast
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Fetch initial session
  const fetchSession = async () => {
    setIsCheckingAuth(true);
    try {
      const res = await fetch('/api/auth/me');
      const data = await res.json();
      setCurrentUser(data.user || null);
    } catch (e) {
      console.error(e);
      setCurrentUser(null);
    } finally {
      setIsCheckingAuth(false);
    }
  };

  // Fetch courses
  const fetchCourses = async () => {
    try {
      const res = await fetch('/api/courses');
      const data = await res.json();
      setCourses(data.courses || []);
    } catch (e) {
      console.error(e);
    }
  };

  // Fetch folders & files for current hierarchy
  const fetchResources = async () => {
    setIsLoading(true);
    try {
      const folderParam = selectedFolder ? `&parentFolderId=${selectedFolder.id}` : '&parentFolderId=null';
      const courseParam = selectedCourse ? `courseId=${selectedCourse.id}` : '';

      // Folders
      const folderRes = await fetch(`/api/folders?${courseParam}${folderParam}`);
      const folderData = await folderRes.json();
      setFolders(folderData.folders || []);

      // Files
      const fileFolderParam = searchQuery
        ? ''
        : (selectedFolder ? `&folderId=${selectedFolder.id}` : '&folderId=null');
      const searchParam = searchQuery ? `&search=${encodeURIComponent(searchQuery)}` : '';
      const tagParam = selectedTag ? `&tag=${encodeURIComponent(selectedTag)}` : '';

      const fileRes = await fetch(`/api/files?${courseParam}${fileFolderParam}${searchParam}${tagParam}`);
      const fileData = await fileRes.json();
      setFiles(fileData.files || []);
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchSession();
  }, []);

  useEffect(() => {
    if (currentUser) {
      fetchCourses();
    }
  }, [currentUser]);

  useEffect(() => {
    if (currentUser) {
      fetchResources();
    }
  }, [selectedCourse?.id, selectedFolder?.id, searchQuery, selectedTag]);

  // Handle Logout
  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch (e) {
      console.error(e);
    }
    setCurrentUser(null);
    setSelectedCourse(null);
    setSelectedFolder(null);
    showToast('Signed out successfully.');
  };

  // Course Deletion Handler
  const handleDeleteCourse = async (courseId: string) => {
    const course = courses.find((c) => c.id === courseId);
    const confirmName = course ? `"${course.title}"` : 'this course';
    if (!confirm(`Are you sure you want to delete ${confirmName}? All uploaded folders and files inside it will be permanently removed.`)) {
      return;
    }

    try {
      const res = await fetch(`/api/courses/${courseId}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) {
        alert(data.error || 'Failed to delete course');
        return;
      }
      if (selectedCourse?.id === courseId) {
        setSelectedCourse(null);
        setSelectedFolder(null);
      }
      fetchCourses();
      fetchResources();
      showToast('Course deleted successfully.');
    } catch (e) {
      console.error(e);
    }
  };

  // File actions
  const handleDownloadFile = (file: FileItem) => {
    window.open(`/api/files/download?id=${file.id}`, '_blank');
  };

  const handleToggleRestricted = async (file: FileItem) => {
    try {
      const res = await fetch(`/api/files/${file.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isRestricted: !file.isRestricted }),
      });
      if (res.ok) {
        fetchResources();
        showToast(
          file.isRestricted
            ? 'File is now public to all enrolled students.'
            : 'File is now restricted.'
        );
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleDeleteFile = async (file: FileItem) => {
    try {
      const res = await fetch(`/api/files/${file.id}`, { method: 'DELETE' });
      if (res.ok) {
        fetchResources();
        showToast(`Deleted file "${file.name}"`);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleDeleteFolder = async (folder: FolderType) => {
    try {
      const res = await fetch(`/api/folders/${folder.id}`, { method: 'DELETE' });
      if (res.ok) {
        fetchResources();
        showToast(`Deleted folder "${folder.name}"`);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const canManageCurrentCourse =
    currentUser?.role === 'admin' ||
    (currentUser?.role === 'instructor' && (!selectedCourse || selectedCourse.instructorId === currentUser.id));

  // Extract all unique tags
  const allTags = Array.from(new Set(files.flatMap((f) => f.tags || [])));

  // If loading session on first boot
  if (isCheckingAuth) {
    return (
      <div className="min-h-screen bg-nexora-darker flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-2 border-nexora-orange/30 border-t-nexora-orange rounded-full animate-spin" />
          <p className="text-xs text-nexora-subtext">Loading Eng.Ahmed Abmaqsoud Platform...</p>
        </div>
      </div>
    );
  }

  // If unauthenticated: render Login screen
  if (!currentUser) {
    return (
      <LoginView
        onLoginSuccess={(user) => {
          setCurrentUser(user);
          fetchCourses();
          showToast(`Welcome back, ${user.name}!`);
        }}
      />
    );
  }

  return (
    <div className="flex h-screen overflow-hidden bg-nexora-dark">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 p-4 rounded-2xl bg-nexora-card border border-nexora-orange text-white text-xs font-medium shadow-glow-md flex items-center gap-2.5 animate-in slide-in-from-bottom-3 duration-200">
          <CheckCircle2 className="w-4 h-4 text-nexora-orange" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Sidebar */}
      <Sidebar
        currentTab={currentTab}
        onTabChange={(tab) => {
          setCurrentTab(tab);
          if (tab === 'courses') {
            setSelectedCourse(null);
            setSelectedFolder(null);
          }
        }}
        currentUser={currentUser}
        onLogout={handleLogout}
        isOpenMobile={isMobileSidebarOpen}
        onCloseMobile={() => setIsMobileSidebarOpen(false)}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col h-full overflow-hidden">
        <Topbar
          onOpenMobileSidebar={() => setIsMobileSidebarOpen(true)}
          currentUser={currentUser}
          onLogout={handleLogout}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          googleDriveConnected={true}
        />

        <main className="flex-1 overflow-y-auto p-4 sm:p-8">
          <div className="max-w-7xl mx-auto space-y-6">
            {/* View Switching */}
            {currentTab === 'dashboard' && (
              <>
                {currentUser?.role === 'admin' && (
                  <AdminDashboard
                    courses={courses}
                    onNavigateCourses={() => setCurrentTab('courses')}
                    onNavigateFiles={() => setCurrentTab('files')}
                    onNavigateUsers={() => setCurrentTab('users')}
                    onOpenCreateCourse={() => setIsCreateCourseOpen(true)}
                    onDeleteCourse={handleDeleteCourse}
                  />
                )}
                {currentUser?.role === 'instructor' && (
                  <InstructorDashboard
                    currentUser={currentUser}
                    courses={courses}
                    onSelectCourse={(c) => {
                      setSelectedCourse(c);
                      setSelectedFolder(null);
                      setCurrentTab('files');
                    }}
                    onOpenUpload={(c) => {
                      setSelectedCourse(c);
                      setIsUploadOpen(true);
                    }}
                    onOpenDriveImport={(c) => {
                      setSelectedCourse(c);
                      setIsDriveImportOpen(true);
                    }}
                    onOpenCreateCourse={() => setIsCreateCourseOpen(true)}
                  />
                )}
                {currentUser?.role === 'student' && (
                  <StudentDashboard
                    currentUser={currentUser}
                    courses={courses}
                    recentFiles={files}
                    onSelectCourse={(c) => {
                      setSelectedCourse(c);
                      setSelectedFolder(null);
                      setCurrentTab('files');
                    }}
                    onPreviewFile={(f) => setPreviewFile(f)}
                    onDownloadFile={handleDownloadFile}
                  />
                )}
              </>
            )}

            {currentTab === 'users' && currentUser?.role === 'admin' && (
              <UserManagementView courses={courses} />
            )}

            {currentTab === 'drive' && <GoogleDriveSyncView />}

            {currentTab === 'analytics' && (
              <AdminDashboard
                courses={courses}
                onNavigateCourses={() => setCurrentTab('courses')}
                onNavigateFiles={() => setCurrentTab('files')}
                onNavigateUsers={() => setCurrentTab('users')}
                onOpenCreateCourse={() => setIsCreateCourseOpen(true)}
                onDeleteCourse={handleDeleteCourse}
              />
            )}

            {currentTab === 'security' && (
              <AdminDashboard
                courses={courses}
                onNavigateCourses={() => setCurrentTab('courses')}
                onNavigateFiles={() => setCurrentTab('files')}
                onNavigateUsers={() => setCurrentTab('users')}
                onOpenCreateCourse={() => setIsCreateCourseOpen(true)}
                onDeleteCourse={handleDeleteCourse}
              />
            )}

            {currentTab === 'courses' && (
              <div className="space-y-6 animate-in fade-in duration-200">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h2 className="text-xl font-bold text-white flex items-center gap-2">
                      <BookOpen className="w-5 h-5 text-nexora-orange" />
                      Academic Course Catalog
                    </h2>
                    <p className="text-xs text-nexora-subtext mt-0.5">
                      Select a course to explore its folders, lecture slides, and confidential exam materials.
                    </p>
                  </div>

                  {currentUser?.role !== 'student' && (
                    <button
                      onClick={() => setIsCreateCourseOpen(true)}
                      className="px-4 py-2 rounded-xl bg-nexora-orange hover:bg-orange-600 text-xs font-semibold text-white shadow-glow-sm hover:shadow-glow-md transition-all flex items-center gap-2 self-start"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Add Course</span>
                    </button>
                  )}
                </div>

                {courses.length === 0 ? (
                  <EmptyState
                    title="No Courses in Catalog"
                    description="You haven't created any courses yet. Click 'Add Course' above to get started."
                    actionText={currentUser?.role !== 'student' ? 'Create First Course' : undefined}
                    onAction={currentUser?.role !== 'student' ? () => setIsCreateCourseOpen(true) : undefined}
                  />
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                    {courses.map((course) => (
                      <div
                        key={course.id}
                        className="p-6 rounded-2xl bg-nexora-card border border-white/10 hover:border-nexora-orange/40 hover:-translate-y-1 transition-all duration-200 flex flex-col justify-between group"
                      >
                        <div>
                          <div className="flex items-center justify-between mb-3">
                            <span className="text-xs font-bold font-mono px-2 py-0.5 rounded bg-orange-500/10 text-nexora-orange border border-orange-500/20">
                              {course.code}
                            </span>

                            {/* Delete Course Button for Admin / Instructor */}
                            {canManageCurrentCourse && (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleDeleteCourse(course.id);
                                }}
                                title="Delete Course"
                                className="p-1.5 rounded-lg text-gray-500 hover:text-red-400 hover:bg-red-500/10 transition-colors"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>

                          <h3
                            onClick={() => {
                              setSelectedCourse(course);
                              setSelectedFolder(null);
                              setCurrentTab('files');
                            }}
                            className="text-base font-bold text-white group-hover:text-nexora-orange transition-colors cursor-pointer"
                          >
                            {course.title}
                          </h3>
                          <p className="text-xs text-nexora-subtext mt-1.5 line-clamp-2 leading-relaxed">
                            {course.description || 'No description provided.'}
                          </p>
                        </div>

                        <div className="pt-5 mt-5 border-t border-white/5 flex items-center justify-between text-xs text-nexora-subtext">
                          <span>{course.term}</span>
                          <button
                            onClick={() => {
                              setSelectedCourse(course);
                              setSelectedFolder(null);
                              setCurrentTab('files');
                            }}
                            className="flex items-center gap-1 font-semibold text-white group-hover:text-nexora-orange transition-colors"
                          >
                            Explore Files <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {currentTab === 'files' && (
              <div className="space-y-6 animate-in fade-in duration-200">
                {/* Header with Breadcrumb Navigation */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-white/5">
                  <div>
                    <BreadcrumbNav
                      selectedCourse={selectedCourse}
                      selectedFolder={selectedFolder}
                      onNavigateRoot={() => {
                        setSelectedCourse(null);
                        setSelectedFolder(null);
                      }}
                      onNavigateCourse={(c) => {
                        setSelectedCourse(c);
                        setSelectedFolder(null);
                      }}
                    />
                    <h2 className="text-xl font-bold text-white mt-1 flex items-center gap-2">
                      <FolderOpen className="w-5 h-5 text-nexora-orange" />
                      {selectedFolder
                        ? selectedFolder.name
                        : (selectedCourse ? `${selectedCourse.code}: ${selectedCourse.title}` : 'All Course Materials')}
                    </h2>
                  </div>

                  {/* Actions (Upload, Drive Import, New Folder, Delete Course) */}
                  {selectedCourse && canManageCurrentCourse && (
                    <div className="flex flex-wrap items-center gap-2.5">
                      <button
                        onClick={() => setIsCreateFolderOpen(true)}
                        className="px-3.5 py-2 rounded-xl bg-nexora-card hover:bg-nexora-charcoal border border-white/10 text-xs font-semibold text-gray-300 hover:text-white transition-all flex items-center gap-2"
                      >
                        <FolderPlus className="w-4 h-4 text-amber-400" />
                        <span>New Folder</span>
                      </button>

                      <button
                        onClick={() => setIsDriveImportOpen(true)}
                        className="px-3.5 py-2 rounded-xl bg-blue-600/20 hover:bg-blue-600/30 border border-blue-500/30 text-xs font-semibold text-blue-300 hover:text-white transition-all flex items-center gap-2"
                      >
                        <Cloud className="w-4 h-4 text-blue-400" />
                        <span>Drive Import</span>
                      </button>

                      <button
                        onClick={() => setIsUploadOpen(true)}
                        className="px-4 py-2 rounded-xl bg-nexora-orange hover:bg-orange-600 text-xs font-semibold text-white shadow-glow-sm hover:shadow-glow-md transition-all flex items-center gap-2"
                      >
                        <Upload className="w-4 h-4" />
                        <span>{selectedFolder ? `Upload to ${selectedFolder.name}` : 'Upload File'}</span>
                      </button>

                      {currentUser?.role === 'admin' && (
                        <button
                          onClick={() => handleDeleteCourse(selectedCourse.id)}
                          className="px-3 py-2 rounded-xl bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 text-red-400 text-xs font-semibold transition-all flex items-center gap-1.5"
                          title="Delete this entire course"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete Course</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {/* Active Folder Indicator Banner */}
                {selectedFolder && (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-2xl bg-orange-500/10 border border-orange-500/20 text-xs">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-xl bg-nexora-orange/20 border border-orange-500/30 flex items-center justify-center text-nexora-orange shrink-0">
                        <Folder className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-gray-400 font-medium">Inside Folder:</span>
                          <span className="text-white font-bold">{selectedFolder.name}</span>
                        </div>
                        <p className="text-[11px] text-nexora-subtext">
                          {files.length} {files.length === 1 ? 'material' : 'materials'} inside this folder
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 self-end sm:self-auto">
                      <button
                        onClick={() => setSelectedFolder(null)}
                        className="px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-gray-300 hover:text-white transition-all text-xs font-medium flex items-center gap-1.5"
                      >
                        ← Back to {selectedCourse?.code || 'Root'}
                      </button>
                      {canManageCurrentCourse && (
                        <button
                          onClick={() => setIsUploadOpen(true)}
                          className="px-3 py-1.5 rounded-xl bg-nexora-orange hover:bg-orange-600 text-white transition-all text-xs font-semibold flex items-center gap-1.5 shadow-glow-sm"
                        >
                          <Upload className="w-3.5 h-3.5" />
                          <span>Upload Here</span>
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {/* Tag Filter Bar */}
                {allTags.length > 0 && (
                  <div className="flex items-center gap-2 overflow-x-auto pb-2 text-xs">
                    <Filter className="w-3.5 h-3.5 text-gray-500 shrink-0" />
                    <button
                      onClick={() => setSelectedTag(null)}
                      className={`px-3 py-1 rounded-full text-[11px] font-medium transition-all shrink-0 ${
                        !selectedTag
                          ? 'bg-nexora-orange text-white shadow-glow-sm'
                          : 'bg-white/5 text-gray-400 hover:text-white'
                      }`}
                    >
                      All Tags
                    </button>
                    {allTags.map((tag) => (
                      <button
                        key={tag}
                        onClick={() => setSelectedTag(selectedTag === tag ? null : tag)}
                        className={`px-3 py-1 rounded-full text-[11px] font-medium transition-all shrink-0 ${
                          selectedTag === tag
                            ? 'bg-nexora-orange text-white shadow-glow-sm'
                            : 'bg-white/5 text-gray-400 hover:text-white'
                        }`}
                      >
                        #{tag}
                      </button>
                    ))}
                  </div>
                )}

                {/* Subfolders Section */}
                {folders.length > 0 && (
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-nexora-subtext mb-3">
                      Folders ({folders.length})
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                      {folders.map((folder) => (
                        <FolderCard
                          key={folder.id}
                          folder={folder}
                          onSelect={(f) => setSelectedFolder(f)}
                          onDelete={handleDeleteFolder}
                          canManage={canManageCurrentCourse}
                        />
                      ))}
                    </div>
                  </div>
                )}

                {/* Files Section */}
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-nexora-subtext">
                      Files & Materials ({files.length})
                    </h3>
                    {selectedFolder && (
                      <button
                        onClick={() => setSelectedFolder(null)}
                        className="text-xs text-nexora-orange hover:text-orange-400 font-medium"
                      >
                        Back to course root
                      </button>
                    )}
                  </div>

                  {isLoading ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      <FileCardSkeleton />
                      <FileCardSkeleton />
                    </div>
                  ) : files.length === 0 ? (
                    <EmptyState
                      title="No resources found"
                      description={
                        searchQuery
                          ? `No materials matched "${searchQuery}".`
                          : 'No files uploaded yet.'
                      }
                      actionText={selectedCourse && canManageCurrentCourse ? 'Upload First File' : undefined}
                      onAction={selectedCourse && canManageCurrentCourse ? () => setIsUploadOpen(true) : undefined}
                    />
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      {files.map((file) => (
                        <FileCard
                          key={file.id}
                          file={file}
                          onPreview={(f) => setPreviewFile(f)}
                          onDownload={handleDownloadFile}
                          onToggleRestricted={handleToggleRestricted}
                          onDelete={handleDeleteFile}
                          onMove={canManageCurrentCourse ? (f) => setFileToMove(f) : undefined}
                          canManage={canManageCurrentCourse}
                        />
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </main>
      </div>

      {/* Modals */}
      {previewFile && (
        <FilePreviewModal
          file={previewFile}
          onClose={() => setPreviewFile(null)}
          onDownload={handleDownloadFile}
        />
      )}

      {isUploadOpen && selectedCourse && (
        <FileUploader
          course={selectedCourse}
          currentFolder={selectedFolder}
          onSuccess={() => {
            fetchResources();
            showToast('File uploaded successfully.');
          }}
          onClose={() => setIsUploadOpen(false)}
        />
      )}

      {isDriveImportOpen && selectedCourse && (
        <DriveImportModal
          course={selectedCourse}
          currentFolder={selectedFolder}
          onSuccess={() => {
            fetchResources();
            showToast('Google Drive material imported successfully.');
          }}
          onClose={() => setIsDriveImportOpen(false)}
        />
      )}

      {isCreateCourseOpen && (
        <CreateCourseModal
          onSuccess={() => {
            fetchCourses();
            showToast('Course created successfully.');
          }}
          onClose={() => setIsCreateCourseOpen(false)}
        />
      )}

      {isCreateFolderOpen && selectedCourse && (
        <CreateFolderModal
          course={selectedCourse}
          parentFolder={selectedFolder}
          onSuccess={() => {
            fetchResources();
            showToast('Folder created successfully.');
          }}
          onClose={() => setIsCreateFolderOpen(false)}
        />
      )}

      {fileToMove && selectedCourse && (
        <MoveFileModal
          file={fileToMove}
          course={selectedCourse}
          onSuccess={() => {
            fetchResources();
            showToast(`Moved "${fileToMove.name}" successfully.`);
          }}
          onClose={() => setFileToMove(null)}
        />
      )}
    </div>
  );
}
