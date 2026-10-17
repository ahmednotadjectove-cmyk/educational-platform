'use client';

import React from 'react';
import { Course, FileItem, User } from '@/lib/types';
import { BookOpen, Upload, Cloud, Plus, ArrowRight, FolderPlus } from 'lucide-react';
import EmptyState from '../ui/EmptyState';

interface InstructorDashboardProps {
  currentUser: User;
  courses: (Course & { isInstructor?: boolean })[];
  onSelectCourse: (course: Course) => void;
  onOpenUpload: (course: Course) => void;
  onOpenDriveImport: (course: Course) => void;
  onOpenCreateCourse: () => void;
}

export default function InstructorDashboard({
  currentUser,
  courses,
  onSelectCourse,
  onOpenUpload,
  onOpenDriveImport,
  onOpenCreateCourse,
}: InstructorDashboardProps) {
  const myCourses = courses.filter((c) => c.instructorId === currentUser.id);

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-orange-500/10 text-nexora-orange border border-orange-500/20">
              Instructor Workspace
            </span>
          </div>
          <h2 className="text-2xl font-bold text-white tracking-tight mt-1">
            Welcome, {currentUser.name}
          </h2>
          <p className="text-xs text-nexora-subtext mt-0.5">
            Manage your course curriculums, organize lecture directories, and publish restricted exams.
          </p>
        </div>

        <button
          onClick={onOpenCreateCourse}
          className="px-4 py-2 rounded-xl bg-nexora-orange hover:bg-orange-600 text-xs font-semibold text-white shadow-glow-sm hover:shadow-glow-md transition-all flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          <span>Create New Course</span>
        </button>
      </div>

      {/* Courses Managed */}
      <div>
        <h3 className="text-base font-bold text-white mb-4 flex items-center gap-2">
          <BookOpen className="w-4 h-4 text-nexora-orange" />
          Courses Under Your Instruction ({myCourses.length})
        </h3>

        {myCourses.length === 0 ? (
          <EmptyState
            title="No Courses Assigned Yet"
            description="You don't have any active courses yet. Click 'Create New Course' to launch a curriculum."
            actionText="Create Course"
            onAction={onOpenCreateCourse}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {myCourses.map((course) => (
              <div
                key={course.id}
                className="p-6 rounded-2xl bg-nexora-card border border-white/10 hover:border-nexora-orange/40 hover:-translate-y-1 transition-all duration-200 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-bold font-mono px-2 py-0.5 rounded bg-orange-500/10 text-nexora-orange border border-orange-500/20">
                      {course.code}
                    </span>
                    <span className="text-[11px] text-gray-400">
                      {course.enrolledStudentsCount || 0} students enrolled
                    </span>
                  </div>

                  <h4
                    onClick={() => onSelectCourse(course)}
                    className="text-base font-bold text-white hover:text-nexora-orange cursor-pointer transition-colors"
                  >
                    {course.title}
                  </h4>
                  <p className="text-xs text-nexora-subtext mt-1.5 line-clamp-2 leading-relaxed">
                    {course.description || 'No description provided.'}
                  </p>
                </div>

                <div className="pt-5 mt-5 border-t border-white/5 space-y-3">
                  <div className="flex items-center justify-between text-xs text-gray-400">
                    <span>{course.filesCount || 0} resources uploaded</span>
                    <button
                      onClick={() => onSelectCourse(course)}
                      className="text-xs font-semibold text-nexora-orange hover:text-orange-400 flex items-center gap-1"
                    >
                      Open Manager <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <button
                      onClick={() => onOpenUpload(course)}
                      className="px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-white text-[11px] font-semibold border border-white/5 flex items-center justify-center gap-1.5 transition-all"
                    >
                      <Upload className="w-3 h-3 text-nexora-orange" />
                      <span>Upload</span>
                    </button>
                    <button
                      onClick={() => onOpenDriveImport(course)}
                      className="px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-white text-[11px] font-semibold border border-white/5 flex items-center justify-center gap-1.5 transition-all"
                    >
                      <Cloud className="w-3 h-3 text-blue-400" />
                      <span>Drive Import</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
