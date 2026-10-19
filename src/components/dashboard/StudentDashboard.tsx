'use client';

import React from 'react';
import { Course, FileItem, User } from '@/lib/types';
import { BookOpen, FileText, ArrowRight, Download, Eye, Sparkles, CheckCircle2 } from 'lucide-react';
import EmptyState from '../ui/EmptyState';

interface StudentDashboardProps {
  currentUser: User;
  courses: (Course & { isEnrolled?: boolean })[];
  recentFiles: FileItem[];
  onSelectCourse: (course: Course) => void;
  onPreviewFile: (file: FileItem) => void;
  onDownloadFile: (file: FileItem) => void;
}

export default function StudentDashboard({
  currentUser,
  courses,
  recentFiles,
  onSelectCourse,
  onPreviewFile,
  onDownloadFile,
}: StudentDashboardProps) {
  const enrolledCourses = courses.filter((c) => c.isEnrolled);

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* Hero Welcome */}
      <div className="p-8 rounded-3xl bg-gradient-to-r from-nexora-card via-nexora-card to-orange-950/20 border border-white/10 relative overflow-hidden">
        <div className="relative z-10 max-w-2xl">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-orange-500/10 text-nexora-orange border border-orange-500/20 text-xs font-semibold mb-3">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Eng. Ahmed Abmaqsoud • Learning Portal</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Welcome back, {currentUser.name}!
          </h2>
          <p className="text-xs sm:text-sm text-nexora-subtext mt-2 leading-relaxed">
            {enrolledCourses.length > 0 ? (
              <>
                You are enrolled in <span className="text-white font-semibold">{enrolledCourses.length} active courses</span>. All your syllabus slides, lab notebooks, and materials are synced below.
              </>
            ) : (
              'You are not enrolled in any courses yet. Contact your instructor or administrator to enroll you in your courses.'
            )}
          </p>
        </div>

        <div className="absolute right-0 bottom-0 translate-x-12 translate-y-12 w-64 h-64 bg-nexora-orange/10 rounded-full blur-3xl pointer-events-none" />
      </div>

      {/* Enrolled Courses Grid */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-nexora-orange" />
              My Enrolled Courses
            </h3>
            <p className="text-xs text-nexora-subtext">Direct access to course resources and folders</p>
          </div>
        </div>

        {enrolledCourses.length === 0 ? (
          <EmptyState
            title="No Enrolled Courses"
            description="You have not been assigned to any course yet. The admin can enroll you from User Management."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {enrolledCourses.map((course) => (
              <div
                key={course.id}
                onClick={() => onSelectCourse(course)}
                className="p-5 rounded-2xl bg-nexora-card border border-white/10 hover:border-nexora-orange/40 hover:-translate-y-1 transition-all duration-200 cursor-pointer group flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-bold font-mono px-2 py-0.5 rounded bg-orange-500/10 text-nexora-orange border border-orange-500/20">
                      {course.code}
                    </span>
                    <span className="text-[11px] text-emerald-400 flex items-center gap-1 font-medium">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Enrolled
                    </span>
                  </div>

                  <h4 className="text-sm font-bold text-white group-hover:text-nexora-orange transition-colors line-clamp-1">
                    {course.title}
                  </h4>
                  <p className="text-xs text-nexora-subtext mt-1 line-clamp-2 leading-relaxed">
                    {course.description}
                  </p>
                </div>

                <div className="pt-4 mt-4 border-t border-white/5 flex items-center justify-between text-xs text-nexora-subtext">
                  <span>{course.term}</span>
                  <span className="flex items-center gap-1 font-semibold text-white group-hover:text-nexora-orange transition-colors">
                    Open Course <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Recent Resources */}
      {recentFiles.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <FileText className="w-4 h-4 text-nexora-orange" />
                Recent Academic Resources
              </h3>
              <p className="text-xs text-nexora-subtext">Recently uploaded materials across your subjects</p>
            </div>
          </div>

          <div className="rounded-2xl bg-nexora-card border border-white/10 divide-y divide-white/5 overflow-hidden">
            {recentFiles.slice(0, 5).map((file) => (
              <div
                key={file.id}
                className="p-4 flex items-center justify-between hover:bg-white/5 transition-colors"
              >
                <div className="flex items-center gap-3.5 overflow-hidden">
                  <div className="w-9 h-9 rounded-xl bg-orange-500/10 border border-orange-500/20 flex items-center justify-center text-nexora-orange shrink-0">
                    <FileText className="w-4 h-4" />
                  </div>
                  <div className="truncate">
                    <p className="text-xs font-semibold text-white truncate">{file.name}</p>
                    <p className="text-[11px] text-nexora-subtext">
                      {file.sizeBytes >= 1024 * 1024
                        ? `${(file.sizeBytes / (1024 * 1024)).toFixed(1)} MB`
                        : `${(file.sizeBytes / 1024).toFixed(1)} KB`}{' '}
                      • {file.uploaderName}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => onPreviewFile(file)}
                    className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-gray-300 hover:text-white transition-all"
                    title="Preview"
                  >
                    <Eye className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => onDownloadFile(file)}
                    className="p-2 rounded-xl bg-nexora-orange/10 hover:bg-nexora-orange hover:text-white text-nexora-orange transition-all border border-orange-500/20"
                    title="Download"
                  >
                    <Download className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
