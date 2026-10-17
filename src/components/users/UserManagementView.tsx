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
} from 'lucide-react';

interface UserManagementViewProps {
  courses: Course[];
}

export default function UserManagementView({ courses }: UserManagementViewProps) {
  const [users, setUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isAddUserOpen, setIsAddUserOpen] = useState(false);
  const [resetPasswordUser, setResetPasswordUser] = useState<User | null>(null);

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
      showNotice(`User @${username} created successfully.`);
    } catch (err: any) {
      setFormError(err.message || 'Creation error');
    }
  };

  const handleDeleteUser = async (user: User) => {
    if (!confirm(`Are you sure you want to delete user ${user.name} (@${user.username || user.email})?`)) {
      return;
    }

    try {
      const res = await fetch(`/api/users/${user.id}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) {
        alert(data.error || 'Failed to delete user');
        return;
      }
      fetchUsers();
      showNotice(`Deleted user ${user.name}`);
    } catch (e) {
      console.error(e);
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
      showNotice(`Password reset for ${resetPasswordUser.name}`);
    } catch (e) {
      console.error(e);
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
              User Access Control
            </span>
          </div>
          <h2 className="text-2xl font-bold text-white tracking-tight mt-1">
            Registered Users & Accounts
          </h2>
          <p className="text-xs text-nexora-subtext mt-0.5">
            Only accounts created here by the Admin can log into the platform.
          </p>
        </div>

        <button
          onClick={() => {
            setFormError(null);
            setIsAddUserOpen(true);
          }}
          className="px-4 py-2 rounded-xl bg-nexora-orange hover:bg-orange-600 text-xs font-semibold text-white shadow-glow-sm hover:shadow-glow-md transition-all flex items-center gap-2 self-start"
        >
          <UserPlus className="w-4 h-4" />
          <span>Add New User</span>
        </button>
      </div>

      {/* Users Table */}
      <div className="rounded-2xl bg-nexora-card border border-white/10 p-6 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-white/5 text-gray-500 font-medium">
                <th className="pb-3 px-3">Full Name</th>
                <th className="pb-3 px-3">Username / Login</th>
                <th className="pb-3 px-3">Role</th>
                <th className="pb-3 px-3">Created</th>
                <th className="pb-3 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 text-gray-300">
              {isLoading ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-gray-500">
                    Loading registered accounts...
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-gray-500">
                    No users registered yet. Click &quot;Add New User&quot; above.
                  </td>
                </tr>
              ) : (
                users.map((u) => {
                  const isAdmin = u.role === 'admin';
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
                      <td className="py-3.5 px-3 font-mono text-[11px] text-gray-400">
                        {new Date(u.createdAt).toLocaleDateString()}
                      </td>
                      <td className="py-3.5 px-3 text-right">
                        <div className="flex items-center justify-end gap-1.5">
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
                              onClick={() => handleDeleteUser(u)}
                              title="Delete User"
                              className="p-1.5 rounded-lg hover:bg-red-500/10 text-gray-400 hover:text-red-400 transition-colors"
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
