'use client';

import React, { useState, useEffect } from 'react';
import { User, Course } from '@/lib/types';
import {
  Users,
  UserPlus,
  Trash2,
  Key,
  ShieldCheck,
  GraduationCap,
  BookOpen,
  X,
  AlertCircle,
  CheckCircle2,
  Lock,
  Search,
  Filter,
  AlertTriangle,
  UserX,
  Check,
} from 'lucide-react';

interface UserManagementViewProps {
  courses: Course[];
}

export default function UserManagementView({ courses }: UserManagementViewProps) {
  const [users, setUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRoleFilter, setSelectedRoleFilter] = useState<'all' | 'student' | 'instructor' | 'admin'>('all');

  // Modals state
  const [isAddUserOpen, setIsAddUserOpen] = useState(false);
  const [resetPasswordUser, setResetPasswordUser] = useState<User | null>(null);
  const [userToDelete, setUserToDelete] = useState<User | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [manageCoursesUser, setManageCoursesUser] = useState<User | null>(null);
  const [userEnrolledCourseIds, setUserEnrolledCourseIds] = useState<string[]>([]);
  const [isSavingCourses, setIsSavingCourses] = useState(false);

  // New user form state
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'student' | 'instructor'>('student');
  const [selectedCourseIds, setSelectedCourseIds] = useState<string[]>([]);

  // Reset password form state
  const [newPassword, setNewPassword] = useState('');

  const [formError, setFormError] = useState<string | null>(null);
  const [notification, setNotification] = useState<string | null>(null);

  const showNotice = (msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 3500);
  };

  const fetchUsers = async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/users');
      const data = await res.json();
      if (res.ok) {
        setUsers(data.users || []);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!name.trim() || !username.trim() || !password.trim()) {
      setFormError('Please enter full name, username, and password.');
      return;
    }

    try {
      const res = await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          username: username.trim(),
          email: email.trim() || `${username.trim().toLowerCase()}@abmaqsoud.edu`,
          password: password.trim(),
          role,
          courseIds: selectedCourseIds,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to create user');
      }

      setIsAddUserOpen(false);
      setName('');
      setUsername('');
      setEmail('');
      setPassword('');
      setSelectedCourseIds([]);
      fetchUsers();
      showNotice(`User @${username} created and authorized successfully.`);
    } catch (err: any) {
      setFormError(err.message || 'Creation error');
    }
  };

  const handleConfirmDelete = async () => {
    if (!userToDelete) return;
    setIsDeleting(true);

    try {
      const res = await fetch(`/api/users/${userToDelete.id}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) {
        alert(data.error || 'Failed to delete user');
        return;
      }
      setUserToDelete(null);
      fetchUsers();
      showNotice(`User ${userToDelete.name} deleted and access permanently revoked.`);
    } catch (e) {
      console.error(e);
      alert('Error communicating with server.');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetPasswordUser || !newPassword.trim()) return;

    try {
      const res = await fetch(`/api/users/${resetPasswordUser.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: newPassword.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data.error || 'Failed to reset password');
        return;
      }
      setResetPasswordUser(null);
      setNewPassword('');
      showNotice(`Password successfully updated for ${resetPasswordUser.name}`);
    } catch (e) {
      console.error(e);
    }
  };

  const openManageCourses = (user: User) => {
    setManageCoursesUser(user);
    setUserEnrolledCourseIds(user.enrolledCourseIds || []);
  };

  const handleSaveCourseEnrollments = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manageCoursesUser) return;
    setIsSavingCourses(true);

    try {
      const res = await fetch(`/api/users/${manageCoursesUser.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ courseIds: userEnrolledCourseIds }),
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data.error || 'Failed to update course enrollments');
        return;
      }
      setManageCoursesUser(null);
      fetchUsers();
      showNotice(`Course access updated for ${manageCoursesUser.name}`);
    } catch (e) {
      console.error(e);
    } finally {
      setIsSavingCourses(false);
    }
  };

  const getRoleIcon = (r: string) => {
    switch (r) {
      case 'admin':
        return <ShieldCheck className="w-3.5 h-3.5 text-nexora-orange" />;
      case 'instructor':
        return <BookOpen className="w-3.5 h-3.5 text-amber-400" />;
      default:
        return <GraduationCap className="w-3.5 h-3.5 text-blue-400" />;
    }
  };

  // Filtered users
  const filteredUsers = users.filter((u) => {
    const matchesRole = selectedRoleFilter === 'all' || u.role === selectedRoleFilter;
    const q = searchQuery.toLowerCase().trim();
    const matchesSearch =
      !q ||
      u.name.toLowerCase().includes(q) ||
      (u.username && u.username.toLowerCase().includes(q)) ||
      u.email.toLowerCase().includes(q);
    return matchesRole && matchesSearch;
  });

  const studentCount = users.filter((u) => u.role === 'student').length;
  const instructorCount = users.filter((u) => u.role === 'instructor').length;
  const adminCount = users.filter((u) => u.role === 'admin').length;

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {notification && (
        <div className="p-3.5 rounded-2xl bg-orange-500/10 border border-orange-500/30 text-orange-400 text-xs flex items-center gap-2 shadow-glow-sm">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notification}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-orange-500/10 text-nexora-orange border border-orange-500/20">
              User Access & Permission Control
            </span>
          </div>
          <h2 className="text-2xl font-bold text-white tracking-tight mt-1">
            Registered Users & Accounts
          </h2>
          <p className="text-xs text-nexora-subtext mt-0.5">
            Only accounts registered here by the Admin have access to the platform. Deleting an account revokes access immediately.
          </p>
        </div>

        <button
          onClick={() => {
            setFormError(null);
            setIsAddUserOpen(true);
          }}
          className="px-4 py-2.5 rounded-xl bg-nexora-orange hover:bg-orange-600 text-xs font-semibold text-white shadow-glow-sm hover:shadow-glow-md transition-all flex items-center gap-2 self-start"
        >
          <UserPlus className="w-4 h-4" />
          <span>Add New User</span>
        </button>
      </div>

      {/* Quick Summary Badges */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-3 rounded-2xl bg-nexora-card border border-white/5">
          <p className="text-[11px] text-nexora-subtext">Total Accounts</p>
          <p className="text-lg font-bold text-white mt-0.5">{users.length}</p>
        </div>
        <div className="p-3 rounded-2xl bg-nexora-card border border-white/5">
          <p className="text-[11px] text-blue-400">Students</p>
          <p className="text-lg font-bold text-blue-300 mt-0.5">{studentCount}</p>
        </div>
        <div className="p-3 rounded-2xl bg-nexora-card border border-white/5">
          <p className="text-[11px] text-amber-400">Instructors</p>
          <p className="text-lg font-bold text-amber-300 mt-0.5">{instructorCount}</p>
        </div>
        <div className="p-3 rounded-2xl bg-nexora-card border border-white/5">
          <p className="text-[11px] text-nexora-orange">Admins</p>
          <p className="text-lg font-bold text-orange-300 mt-0.5">{adminCount}</p>
        </div>
      </div>

      {/* Search & Filter Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 p-3.5 rounded-2xl bg-nexora-card border border-white/10">
        <div className="relative flex-1">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Search by name, @username, or email..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-nexora-charcoal/60 border border-white/5 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-nexora-orange"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto text-xs pb-1 sm:pb-0">
          <Filter className="w-3.5 h-3.5 text-gray-500 shrink-0" />
          {(['all', 'student', 'instructor', 'admin'] as const).map((r) => (
            <button
              key={r}
              onClick={() => setSelectedRoleFilter(r)}
              className={`px-3 py-1.5 rounded-xl text-[11px] font-medium capitalize transition-all shrink-0 ${
                selectedRoleFilter === r
                  ? 'bg-nexora-orange text-white shadow-glow-sm'
                  : 'bg-white/5 text-gray-400 hover:text-white'
              }`}
            >
              {r === 'all' ? 'All Roles' : r}
            </button>
          ))}
        </div>
      </div>

      {/* MOBILE VIEW: Responsive Cards (visible on sm/mobile screens) */}
      <div className="block md:hidden space-y-3">
        {isLoading ? (
          <div className="py-12 text-center text-xs text-gray-500 bg-nexora-card rounded-2xl border border-white/5">
            Loading registered accounts...
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="py-12 text-center text-xs text-gray-500 bg-nexora-card rounded-2xl border border-white/5">
            {searchQuery ? `No users matching "${searchQuery}".` : 'No registered users found.'}
          </div>
        ) : (
          filteredUsers.map((u) => {
            const isAdmin = u.role === 'admin';
            const enrolledCount = u.enrolledCourseIds ? u.enrolledCourseIds.length : 0;
            return (
              <div
                key={u.id}
                className="p-4 rounded-2xl bg-nexora-card border border-white/10 space-y-3 shadow-sm"
              >
                {/* User Info Header */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 overflow-hidden">
                    <div className="w-10 h-10 rounded-xl bg-nexora-charcoal border border-white/10 flex items-center justify-center font-bold text-nexora-orange text-sm shrink-0">
                      {u.name.charAt(0)}
                    </div>
                    <div className="truncate">
                      <p className="font-semibold text-white text-xs truncate">{u.name}</p>
                      <p className="text-[11px] font-mono text-orange-400 mt-0.5 truncate">
                        @{u.username || u.email.split('@')[0]}
                      </p>
                      <p className="text-[10px] text-gray-500 truncate">{u.email}</p>
                    </div>
                  </div>

                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold border shrink-0 ${
                      isAdmin
                        ? 'bg-orange-500/10 text-orange-400 border-orange-500/20'
                        : u.role === 'instructor'
                        ? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                        : 'bg-blue-500/10 text-blue-400 border-blue-500/20'
                    }`}
                  >
                    {getRoleIcon(u.role)}
                    <span className="capitalize">{u.role}</span>
                  </span>
                </div>

                {/* Course Enrollment Info */}
                {!isAdmin && (
                  <div className="p-2 rounded-xl bg-black/20 border border-white/5 text-[11px] flex items-center justify-between">
                    <span className="text-nexora-subtext">Course Access:</span>
                    <button
                      onClick={() => openManageCourses(u)}
                      className="text-nexora-orange hover:underline font-medium flex items-center gap-1"
                    >
                      <BookOpen className="w-3 h-3" />
                      <span>{enrolledCount} {enrolledCount === 1 ? 'course' : 'courses'}</span>
                    </button>
                  </div>
                )}

                {/* Action Buttons for Mobile */}
                <div className="pt-2 border-t border-white/5 flex items-center gap-2">
                  <button
                    onClick={() => {
                      setResetPasswordUser(u);
                      setNewPassword('');
                    }}
                    className="flex-1 py-2 px-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-gray-300 hover:text-white text-xs font-medium flex items-center justify-center gap-1.5 transition-all"
                  >
                    <Key className="w-3.5 h-3.5 text-amber-400" />
                    <span>Password</span>
                  </button>

                  {!isAdmin && (
                    <>
                      <button
                        onClick={() => openManageCourses(u)}
                        className="py-2 px-2.5 rounded-xl bg-blue-500/10 hover:bg-blue-500/20 text-blue-300 text-xs font-medium flex items-center justify-center gap-1.5 transition-all"
                        title="Manage Course Access"
                      >
                        <BookOpen className="w-3.5 h-3.5 text-blue-400" />
                        <span>Courses</span>
                      </button>

                      <button
                        onClick={() => setUserToDelete(u)}
                        className="py-2 px-3 rounded-xl bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 text-red-400 hover:text-red-300 text-xs font-semibold flex items-center justify-center gap-1.5 transition-all"
                        title="Delete User and Revoke Access"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete</span>
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* DESKTOP VIEW: Table (visible on md/desktop screens) */}
      <div className="hidden md:block rounded-2xl bg-nexora-card border border-white/10 p-6 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-white/5 text-gray-500 font-medium">
                <th className="pb-3 px-3">Full Name</th>
                <th className="pb-3 px-3">Username / Login</th>
                <th className="pb-3 px-3">Role</th>
                <th className="pb-3 px-3">Course Access</th>
                <th className="pb-3 px-3">Created</th>
                <th className="pb-3 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 text-gray-300">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-gray-500">
                    Loading registered accounts...
                  </td>
                </tr>
              ) : filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-gray-500">
                    {searchQuery ? `No users matching "${searchQuery}".` : 'No registered users found.'}
                  </td>
                </tr>
              ) : (
                filteredUsers.map((u) => {
                  const isAdmin = u.role === 'admin';
                  const enrolledCount = u.enrolledCourseIds ? u.enrolledCourseIds.length : 0;
                  return (
                    <tr key={u.id} className="hover:bg-white/5 transition-colors">
                      <td className="py-3.5 px-3">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-nexora-charcoal border border-white/10 flex items-center justify-center font-bold text-nexora-orange text-xs">
                            {u.name.charAt(0)}
                          </div>
                          <div>
                            <p className="font-semibold text-white">{u.name}</p>
                            <p className="text-[11px] text-gray-400">{u.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-3 font-mono text-[11px] text-orange-300">
                        @{u.username || u.email.split('@')[0]}
                      </td>
                      <td className="py-3.5 px-3">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-semibold border ${
                            isAdmin
                              ? 'bg-orange-500/10 text-orange-400 border-orange-500/20'
                              : u.role === 'instructor'
                              ? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                              : 'bg-blue-500/10 text-blue-400 border-blue-500/20'
                          }`}
                        >
                          {getRoleIcon(u.role)}
                          <span className="capitalize">{u.role}</span>
                        </span>
                      </td>
                      <td className="py-3.5 px-3">
                        {isAdmin ? (
                          <span className="text-[11px] text-nexora-subtext">All Courses (Admin)</span>
                        ) : (
                          <button
                            onClick={() => openManageCourses(u)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-[11px] text-gray-300 hover:text-white transition-colors"
                          >
                            <BookOpen className="w-3 h-3 text-blue-400" />
                            <span>{enrolledCount} {enrolledCount === 1 ? 'course' : 'courses'}</span>
                          </button>
                        )}
                      </td>
                      <td className="py-3.5 px-3 font-mono text-[11px] text-gray-400">
                        {new Date(u.createdAt).toLocaleDateString()}
                      </td>
                      <td className="py-3.5 px-3 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {!isAdmin && (
                            <button
                              onClick={() => openManageCourses(u)}
                              title="Manage Course Access"
                              className="p-1.5 rounded-lg hover:bg-blue-500/10 text-gray-400 hover:text-blue-400 transition-colors"
                            >
                              <BookOpen className="w-4 h-4" />
                            </button>
                          )}

                          <button
                            onClick={() => {
                              setResetPasswordUser(u);
                              setNewPassword('');
                            }}
                            title="Reset Password"
                            className="p-1.5 rounded-lg hover:bg-white/10 text-gray-400 hover:text-amber-400 transition-colors"
                          >
                            <Key className="w-4 h-4" />
                          </button>

                          {!isAdmin && (
                            <button
                              onClick={() => setUserToDelete(u)}
                              title="Delete User & Revoke Access"
                              className="p-1.5 rounded-lg hover:bg-red-500/20 text-gray-400 hover:text-red-400 transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Delete User Confirmation Modal */}
      {userToDelete && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-3xl bg-nexora-card border border-red-500/30 shadow-2xl p-6 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-4 border-b border-white/5">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-red-500/10 border border-red-500/30 flex items-center justify-center text-red-400">
                  <UserX className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">Delete User & Revoke Access</h3>
                  <p className="text-[11px] text-red-400">حذف المستخدم وسحب جميع الصلاحيات</p>
                </div>
              </div>
              <button
                onClick={() => setUserToDelete(null)}
                disabled={isDeleting}
                className="p-1 rounded-xl text-gray-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="my-4 space-y-3 text-xs">
              <div className="p-3 rounded-2xl bg-white/5 border border-white/5 space-y-1">
                <p className="text-gray-400">User to delete:</p>
                <p className="text-white font-bold text-sm">{userToDelete.name}</p>
                <p className="font-mono text-orange-400">@{userToDelete.username || userToDelete.email}</p>
              </div>

              <div className="space-y-2 text-gray-300">
                <div className="flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <span>
                    <strong>Immediate Session Invalidation:</strong> Active logins and session tokens will be terminated immediately. The user will be blocked from logging in.
                  </span>
                </div>
                <div className="flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <span>
                    <strong>Enrollments Erased:</strong> All course enrollments and permissions will be permanently purged from the database.
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-2.5 pt-4 border-t border-white/5">
              <button
                type="button"
                onClick={() => setUserToDelete(null)}
                disabled={isDeleting}
                className="px-4 py-2 rounded-xl border border-white/10 text-xs font-semibold text-gray-400 hover:text-white"
              >
                Cancel / إلغاء
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={isDeleting}
                className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 disabled:opacity-50 text-xs font-semibold text-white shadow-glow-sm flex items-center gap-2"
              >
                {isDeleting ? (
                  <>
                    <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>Revoking Access...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete User / حذف نهائي</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Manage Course Access Modal */}
      {manageCoursesUser && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-3xl bg-nexora-card border border-white/10 shadow-2xl p-6 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-4 border-b border-white/5">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400">
                  <BookOpen className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">Manage Course Access</h3>
                  <p className="text-[11px] text-nexora-subtext truncate max-w-[240px]">
                    {manageCoursesUser.name} (@{manageCoursesUser.username})
                  </p>
                </div>
              </div>
              <button
                onClick={() => setManageCoursesUser(null)}
                className="p-1 rounded-xl text-gray-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveCourseEnrollments} className="space-y-4 mt-4 text-xs">
              <p className="text-nexora-subtext">
                Check the courses this user is authorized to access. Unchecking a course revokes their access to its restricted materials.
              </p>

              <div className="max-h-60 overflow-y-auto space-y-2 p-1">
                {courses.length === 0 ? (
                  <p className="text-center py-6 text-gray-500">No courses available.</p>
                ) : (
                  courses.map((c) => {
                    const isChecked = userEnrolledCourseIds.includes(c.id);
                    return (
                      <label
                        key={c.id}
                        className={`p-3 rounded-xl border flex items-center justify-between cursor-pointer transition-all ${
                          isChecked
                            ? 'border-blue-500 bg-blue-500/10 text-white'
                            : 'border-white/5 bg-white/5 text-gray-400 hover:text-white'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 overflow-hidden">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setUserEnrolledCourseIds([...userEnrolledCourseIds, c.id]);
                              } else {
                                setUserEnrolledCourseIds(userEnrolledCourseIds.filter((id) => id !== c.id));
                              }
                            }}
                            className="w-4 h-4 rounded text-blue-500 bg-black/40 border-white/20"
                          />
                          <div className="truncate">
                            <span className="font-mono text-blue-400 font-bold block">{c.code}</span>
                            <span className="text-xs font-semibold truncate block">{c.title}</span>
                          </div>
                        </div>
                        {isChecked && <Check className="w-4 h-4 text-blue-400 shrink-0" />}
                      </label>
                    );
                  })
                )}
              </div>

              <div className="flex justify-end gap-2.5 pt-3 border-t border-white/5">
                <button
                  type="button"
                  onClick={() => setManageCoursesUser(null)}
                  disabled={isSavingCourses}
                  className="px-4 py-2 rounded-xl border border-white/10 text-gray-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingCourses}
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-semibold shadow-glow-sm"
                >
                  {isSavingCourses ? 'Saving...' : 'Save Permissions'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add User Modal */}
      {isAddUserOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-3xl bg-nexora-card border border-white/10 shadow-2xl p-6 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-4 border-b border-white/5">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-orange-500/10 border border-orange-500/20 flex items-center justify-center text-nexora-orange">
                  <UserPlus className="w-4 h-4" />
                </div>
                <h3 className="text-base font-bold text-white">Create New User Account</h3>
              </div>
              <button
                onClick={() => setIsAddUserOpen(false)}
                className="p-1 rounded-xl text-gray-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {formError && (
              <div className="my-4 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleCreateUser} className="space-y-4 mt-4 text-xs">
              <div>
                <label className="font-semibold text-gray-300 block mb-1">Full Name</label>
                <input
                  type="text"
                  placeholder="e.g. Mohamed Ali"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-nexora-charcoal/50 border border-white/10 text-white placeholder-gray-500 focus:outline-none focus:border-nexora-orange"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-gray-300 block mb-1">Username (Login ID)</label>
                  <input
                    type="text"
                    placeholder="e.g. mohamed"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-nexora-charcoal/50 border border-white/10 text-white placeholder-gray-500 focus:outline-none focus:border-nexora-orange font-mono"
                    required
                  />
                </div>
                <div>
                  <label className="font-semibold text-gray-300 block mb-1">Password</label>
                  <input
                    type="password"
                    placeholder="Password for this user"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-nexora-charcoal/50 border border-white/10 text-white placeholder-gray-500 focus:outline-none focus:border-nexora-orange"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-gray-300 block mb-1">Email (Optional)</label>
                  <input
                    type="email"
                    placeholder="e.g. student@gmail.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-nexora-charcoal/50 border border-white/10 text-white placeholder-gray-500 focus:outline-none focus:border-nexora-orange"
                  />
                </div>
                <div>
                  <label className="font-semibold text-gray-300 block mb-1">Account Role</label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as any)}
                    className="w-full px-3 py-2 rounded-xl bg-nexora-charcoal border border-white/10 text-white focus:outline-none focus:border-nexora-orange"
                  >
                    <option value="student">Student</option>
                    <option value="instructor">Instructor</option>
                  </select>
                </div>
              </div>

              {courses.length > 0 && (
                <div>
                  <label className="font-semibold text-gray-300 block mb-1">
                    Enroll Directly in Courses:
                  </label>
                  <div className="max-h-28 overflow-y-auto space-y-1.5 p-2 rounded-xl bg-nexora-charcoal/30 border border-white/5">
                    {courses.map((c) => (
                      <label key={c.id} className="flex items-center gap-2 cursor-pointer text-[11px] text-gray-300">
                        <input
                          type="checkbox"
                          checked={selectedCourseIds.includes(c.id)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setSelectedCourseIds([...selectedCourseIds, c.id]);
                            } else {
                              setSelectedCourseIds(selectedCourseIds.filter((id) => id !== c.id));
                            }
                          }}
                          className="w-3.5 h-3.5 rounded text-nexora-orange bg-black/40 border-white/20"
                        />
                        <span className="font-mono text-orange-400">{c.code}</span>
                        <span className="truncate">{c.title}</span>
                      </label>
                    ))}
                  </div>
                </div>
              )}

              <div className="pt-2 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsAddUserOpen(false)}
                  className="px-4 py-2 rounded-xl border border-white/10 text-gray-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-nexora-orange hover:bg-orange-600 text-white font-semibold shadow-glow-sm transition-all"
                >
                  Save & Authorize User
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reset Password Modal */}
      {resetPasswordUser && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-3xl bg-nexora-card border border-white/10 shadow-2xl p-6 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-white/5">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Lock className="w-4 h-4 text-nexora-orange" />
                Change User Password
              </h3>
              <button
                onClick={() => setResetPasswordUser(null)}
                className="p-1 rounded-xl text-gray-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-nexora-subtext my-3">
              Set a new password for <span className="text-white font-semibold">{resetPasswordUser.name}</span>:
            </p>

            <form onSubmit={handleResetPassword} className="space-y-4 text-xs">
              <div>
                <input
                  type="password"
                  placeholder="New password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-nexora-charcoal/50 border border-white/10 text-white placeholder-gray-500 focus:outline-none focus:border-nexora-orange"
                  required
                  autoFocus
                />
              </div>

              <div className="flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setResetPasswordUser(null)}
                  className="px-3.5 py-1.5 rounded-xl border border-white/10 text-gray-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-xl bg-nexora-orange hover:bg-orange-600 text-white font-semibold shadow-glow-sm"
                >
                  Update Password
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
