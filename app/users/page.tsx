'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Plus, Edit2, ShieldAlert, Check, X, Loader2,
  Users, UserCheck, UserX, Shield, KeyRound, CheckSquare, Square
} from 'lucide-react';

interface PermissionDetail {
  view: boolean;
  edit?: boolean;
}

interface UserPermissions {
  dashboard: PermissionDetail;
  expenses: PermissionDetail;
  categories: PermissionDetail;
  income: PermissionDetail;
  savings: PermissionDetail;
  loans: PermissionDetail;
  users: PermissionDetail;
}

interface User {
  _id: string;
  username: string;
  displayName: string;
  role: 'admin' | 'member';
  isActive: boolean;
  permissions: UserPermissions;
  createdAt: string;
}

const MODULES: { key: keyof UserPermissions; label: string; hasEdit: boolean }[] = [
  { key: 'dashboard', label: 'Dashboard', hasEdit: false },
  { key: 'expenses', label: 'Expenses', hasEdit: true },
  { key: 'categories', label: 'Categories', hasEdit: true },
  { key: 'income', label: 'Income', hasEdit: true },
  { key: 'savings', label: 'Savings', hasEdit: true },
  { key: 'loans', label: 'Loans', hasEdit: true },
  { key: 'users', label: 'Users & Permissions', hasEdit: true },
];

const DEFAULT_PERMISSIONS: UserPermissions = {
  dashboard: { view: true },
  expenses: { view: true, edit: true },
  categories: { view: true, edit: false },
  income: { view: true, edit: true },
  savings: { view: false, edit: false },
  loans: { view: true, edit: true },
  users: { view: false, edit: false },
};

export default function UsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [currentSessionUser, setCurrentSessionUser] = useState<{ userId: string; username: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Modal & Form State
  const [isOpen, setIsOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [formUsername, setFormUsername] = useState('');
  const [formDisplayName, setFormDisplayName] = useState('');
  const [formPassword, setFormPassword] = useState('');
  const [formRole, setFormRole] = useState<'admin' | 'member'>('member');
  const [formPermissions, setFormPermissions] = useState<UserPermissions>(DEFAULT_PERMISSIONS);
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchSession = async () => {
    try {
      const res = await fetch('/api/auth');
      if (res.ok) {
        const data = await res.json();
        if (data.user) {
          setCurrentSessionUser({
            userId: data.user.userId,
            username: data.user.username,
          });
        }
      }
    } catch (err) {
      console.error('Error fetching session:', err);
    }
  };

  const fetchUsers = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const res = await fetch('/api/users');
      if (!res.ok) {
        if (res.status === 403) {
          throw new Error('You do not have permission to view users');
        }
        throw new Error('Failed to load users');
      }
      const data = await res.json();
      setUsers(data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSession();
    fetchUsers();
  }, [fetchUsers]);

  const openAddModal = () => {
    setEditingUser(null);
    setFormUsername('');
    setFormDisplayName('');
    setFormPassword('');
    setFormRole('member');
    setFormPermissions(DEFAULT_PERMISSIONS);
    setFormError('');
    setIsOpen(true);
  };

  const openEditModal = (user: User) => {
    setEditingUser(user);
    setFormUsername(user.username);
    setFormDisplayName(user.displayName);
    setFormPassword('');
    setFormRole(user.role);
    setFormPermissions(user.permissions || DEFAULT_PERMISSIONS);
    setFormError('');
    setIsOpen(true);
  };

  const handlePermissionChange = (moduleKey: keyof UserPermissions, field: 'view' | 'edit', val: boolean) => {
    setFormPermissions((prev) => {
      const updated = { ...prev };
      if (moduleKey === 'dashboard' && field === 'view') {
        updated.dashboard = { view: val };
      } else {
        const current = updated[moduleKey] || { view: false, edit: false };
        if (field === 'view') {
          updated[moduleKey] = {
            ...current,
            view: val,
            // If view is turned off, also turn off edit automatically
            edit: val ? current.edit : false,
          };
        } else {
          updated[moduleKey] = {
            ...current,
            edit: val,
            // If edit is turned on, also turn on view automatically
            view: val ? true : current.view,
          };
        }
      }
      return updated;
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formUsername.trim()) {
      setFormError('Username is required');
      return;
    }
    if (!editingUser && !formPassword.trim()) {
      setFormError('Password is required');
      return;
    }
    if (!formDisplayName.trim()) {
      setFormError('Display name is required');
      return;
    }

    setSubmitting(true);
    setFormError('');

    const url = editingUser ? `/api/users/${editingUser._id}` : '/api/users';
    const method = editingUser ? 'PATCH' : 'POST';

    const payload: any = {
      username: formUsername.trim().toLowerCase(),
      displayName: formDisplayName.trim(),
      role: formRole,
      permissions: formRole === 'admin' ? undefined : formPermissions,
    };

    if (formPassword.trim()) {
      payload.password = formPassword;
    }

    try {
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to save user');
      }

      setIsOpen(false);
      fetchUsers();
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : 'Error saving user');
    } finally {
      setSubmitting(false);
    }
  };

  const toggleUserStatus = async (user: User) => {
    if (currentSessionUser?.userId === user._id) {
      alert('You cannot deactivate your own admin account.');
      return;
    }

    const action = user.isActive ? 'deactivate' : 'activate';
    if (!confirm(`Are you sure you want to ${action} user "${user.displayName}" (@${user.username})?`)) {
      return;
    }

    try {
      const res = await fetch(`/api/users/${user._id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: !user.isActive }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || `Failed to ${action} user`);
      }

      fetchUsers();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : `Error changing user status`);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header Card */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/10 rounded-full blur-2xl pointer-events-none"></div>
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl md:text-3xl font-extrabold text-white">Users & Permissions</h1>
            <p className="text-slate-400 text-sm mt-1">
              Add new members, toggle roles, and fine-tune modular view/edit permissions
            </p>
          </div>
          <button
            onClick={openAddModal}
            className="flex items-center gap-2 px-5 py-3 bg-indigo-500 hover:bg-indigo-600 active:scale-[0.98] transition-all text-white font-semibold rounded-2xl cursor-pointer shadow-md shadow-indigo-500/20 text-sm"
          >
            <Plus className="w-4 h-4" />
            <span>Add User</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-red-950/20 border border-red-900/40 rounded-2xl text-center text-red-200 text-sm">
          {error}
        </div>
      )}

      {/* Users List Grid/Table */}
      <div className="bg-slate-900 border border-slate-850 rounded-2xl shadow-lg overflow-hidden">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3 text-slate-400">
            <Loader2 className="w-8 h-8 animate-spin text-indigo-400" />
            <p className="text-sm">Loading users...</p>
          </div>
        ) : users.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-slate-400">
            <Users className="w-12 h-12 text-slate-650 mb-3" />
            <p className="font-semibold text-white">No Users Found</p>
            <p className="text-xs text-slate-500 mt-1">Create a user to get started</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-950/40">
                  <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">User</th>
                  <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Role</th>
                  <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Status</th>
                  <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Permissions Profile</th>
                  <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {users.map((u) => {
                  const isSelf = currentSessionUser?.userId === u._id;
                  return (
                    <tr key={u._id} className="hover:bg-slate-850/20 transition-colors">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold ${
                            u.role === 'admin' 
                              ? 'bg-gradient-to-tr from-indigo-500/20 to-violet-500/20 border border-indigo-550/30 text-indigo-400' 
                              : 'bg-slate-800 border border-slate-700 text-slate-350'
                          }`}>
                            {u.displayName.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <div className="font-bold text-white flex items-center gap-2">
                              {u.displayName}
                              {isSelf && (
                                <span className="px-1.5 py-0.5 bg-indigo-500/10 border border-indigo-500/20 text-[9px] font-bold text-indigo-400 rounded uppercase tracking-wider">
                                  You
                                </span>
                              )}
                            </div>
                            <div className="text-xs text-slate-500">@{u.username}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-xl border ${
                          u.role === 'admin'
                            ? 'bg-indigo-500/10 border-indigo-500/20 text-indigo-350'
                            : 'bg-slate-950/60 border-slate-800 text-slate-400'
                        }`}>
                          <Shield className="w-3.5 h-3.5" />
                          <span className="capitalize">{u.role}</span>
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-xl border ${
                          u.isActive
                            ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                            : 'bg-red-500/10 border-red-500/20 text-red-400'
                        }`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${u.isActive ? 'bg-emerald-400' : 'bg-red-400'}`}></span>
                          {u.isActive ? 'Active' : 'Deactivated'}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        {u.role === 'admin' ? (
                          <span className="text-xs text-indigo-455 font-semibold">Bypasses limits (Full Access)</span>
                        ) : (
                          <div className="flex flex-wrap gap-1 max-w-sm">
                            {MODULES.map((m) => {
                              const view = u.permissions?.[m.key]?.view;
                              const edit = u.permissions?.[m.key]?.edit;
                              if (!view) return null;
                              return (
                                <span 
                                  key={m.key} 
                                  className="inline-flex items-center px-2 py-0.5 bg-slate-950/60 border border-slate-800 rounded-lg text-[10px] font-medium text-slate-350"
                                >
                                  {m.label}
                                  {edit && <span className="text-emerald-400 ml-1 font-bold">+Edit</span>}
                                </span>
                              );
                            })}
                            {!Object.values(u.permissions || {}).some(p => p.view) && (
                              <span className="text-xs text-slate-600 italic">No modules enabled</span>
                            )}
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => openEditModal(u)}
                            className="p-2 bg-slate-950/40 hover:bg-slate-800 border border-slate-850 hover:border-slate-700 text-slate-350 hover:text-slate-100 rounded-xl transition-all cursor-pointer"
                            title="Edit Permissions & Info"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          
                          <button
                            onClick={() => toggleUserStatus(u)}
                            disabled={isSelf}
                            className={`p-2 border rounded-xl transition-all cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed ${
                              u.isActive
                                ? 'bg-red-500/5 hover:bg-red-500/10 border-red-500/10 hover:border-red-500/20 text-red-400'
                                : 'bg-emerald-500/5 hover:bg-emerald-500/10 border-emerald-500/10 hover:border-emerald-500/20 text-emerald-400'
                            }`}
                            title={isSelf ? 'Cannot deactivate yourself' : u.isActive ? 'Deactivate User' : 'Reactivate User'}
                          >
                            {u.isActive ? <UserX className="w-4 h-4" /> : <UserCheck className="w-4 h-4" />}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Save Modal */}
      {isOpen && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-2xl p-6 shadow-2xl space-y-6 max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="flex justify-between items-center pb-4 border-b border-slate-800">
              <div>
                <h3 className="text-xl font-bold text-white">
                  {editingUser ? 'Edit User Profile' : 'Create New User'}
                </h3>
                <p className="text-xs text-slate-400 mt-1">
                  {editingUser ? `Update detail and permission profile for @${editingUser.username}` : 'Configure credentials and access rights'}
                </p>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="p-2 hover:bg-slate-800 rounded-xl transition-colors cursor-pointer text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {formError && (
              <div className="p-3 bg-red-950/20 border border-red-900/40 rounded-xl text-center text-red-200 text-xs flex items-center justify-center gap-2">
                <ShieldAlert className="w-4 h-4 text-red-400" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleSave} className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Username */}
                <div className="space-y-1.5">
                  <label htmlFor="username" className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    Username
                  </label>
                  <input
                    id="username"
                    type="text"
                    required
                    disabled={!!editingUser}
                    value={formUsername}
                    onChange={(e) => setFormUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''))}
                    placeholder="e.g. user_name"
                    className="w-full px-4 py-2.5 bg-slate-950/50 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-indigo-500 text-sm transition-all disabled:opacity-55 disabled:cursor-not-allowed"
                  />
                </div>

                {/* Display Name */}
                <div className="space-y-1.5">
                  <label htmlFor="display-name" className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    Display Name
                  </label>
                  <input
                    id="display-name"
                    type="text"
                    required
                    value={formDisplayName}
                    onChange={(e) => setFormDisplayName(e.target.value)}
                    placeholder="e.g. John Doe"
                    className="w-full px-4 py-2.5 bg-slate-950/50 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-indigo-500 text-sm transition-all"
                  />
                </div>

                {/* Password */}
                <div className="space-y-1.5">
                  <label htmlFor="password" className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center justify-between">
                    <span>Password</span>
                    {editingUser && <span className="text-[9px] text-slate-500 lowercase font-normal">leave blank to keep current</span>}
                  </label>
                  <div className="relative">
                    <KeyRound className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-550" />
                    <input
                      id="password"
                      type="password"
                      required={!editingUser}
                      value={formPassword}
                      onChange={(e) => setFormPassword(e.target.value)}
                      placeholder={editingUser ? '••••••••' : 'Enter login password'}
                      className="w-full pl-10 pr-4 py-2.5 bg-slate-950/50 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-indigo-500 text-sm transition-all"
                    />
                  </div>
                </div>

                {/* Role */}
                <div className="space-y-1.5">
                  <label htmlFor="role" className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    User Role
                  </label>
                  <div className="relative">
                    <select
                      id="role"
                      value={formRole}
                      onChange={(e) => setFormRole(e.target.value as 'admin' | 'member')}
                      disabled={editingUser?._id === currentSessionUser?.userId}
                      className="w-full px-4 py-2.5 bg-slate-950/50 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-indigo-500 text-sm appearance-none transition-all cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed"
                    >
                      <option value="member">Member</option>
                      <option value="admin">Administrator</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Permissions Grid */}
              {formRole === 'admin' ? (
                <div className="p-4 bg-indigo-500/5 border border-indigo-500/10 rounded-2xl flex items-center gap-3">
                  <Shield className="w-6 h-6 text-indigo-400 shrink-0" />
                  <div>
                    <p className="text-sm font-bold text-white">Administrator Role Assigned</p>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Administrators bypass all modular checkpoints and have full viewing and editing access across the entire app.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    Granular Access Control
                  </span>

                  <div className="bg-slate-950/45 border border-slate-850 rounded-2xl overflow-hidden">
                    <table className="w-full text-left border-collapse text-sm">
                      <thead>
                        <tr className="border-b border-slate-800 bg-slate-900/50">
                          <th className="px-4 py-3 text-xs font-bold text-slate-400 uppercase tracking-wider">Module</th>
                          <th className="px-4 py-3 text-xs font-bold text-slate-400 uppercase tracking-wider text-center">View Access</th>
                          <th className="px-4 py-3 text-xs font-bold text-slate-400 uppercase tracking-wider text-center">Edit / Write Access</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-850">
                        {MODULES.map((m) => {
                          const view = formPermissions[m.key]?.view ?? false;
                          const edit = formPermissions[m.key]?.edit ?? false;

                          return (
                            <tr key={m.key} className="hover:bg-slate-900/20">
                              <td className="px-4 py-3">
                                <span className="font-semibold text-white">{m.label}</span>
                              </td>
                              <td className="px-4 py-3 text-center">
                                <button
                                  type="button"
                                  onClick={() => handlePermissionChange(m.key, 'view', !view)}
                                  className="inline-flex items-center justify-center p-1 rounded-lg hover:bg-slate-800 transition-colors text-slate-400 hover:text-white"
                                >
                                  {view ? (
                                    <CheckSquare className="w-5 h-5 text-indigo-400 fill-indigo-500/10" />
                                  ) : (
                                    <Square className="w-5 h-5 text-slate-600" />
                                  )}
                                </button>
                              </td>
                              <td className="px-4 py-3 text-center">
                                {m.hasEdit ? (
                                  <button
                                    type="button"
                                    onClick={() => handlePermissionChange(m.key, 'edit', !edit)}
                                    className="inline-flex items-center justify-center p-1 rounded-lg hover:bg-slate-800 transition-colors text-slate-400 hover:text-white"
                                  >
                                    {edit ? (
                                      <CheckSquare className="w-5 h-5 text-emerald-450 fill-emerald-500/10" />
                                    ) : (
                                      <Square className="w-5 h-5 text-slate-600" />
                                    )}
                                  </button>
                                ) : (
                                  <span className="text-[10px] text-slate-600 font-semibold tracking-wider uppercase">—</span>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Modal Footer / Buttons */}
              <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-5 py-2.5 bg-slate-950 hover:bg-slate-850 active:scale-[0.98] transition-all text-slate-350 hover:text-white font-semibold rounded-xl text-sm border border-slate-850 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex items-center gap-2 px-5 py-2.5 bg-indigo-500 hover:bg-indigo-600 active:scale-[0.98] transition-all text-white font-semibold rounded-xl text-sm cursor-pointer disabled:opacity-60 shadow-md shadow-indigo-500/20"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Saving...</span>
                    </>
                  ) : (
                    <span>Save User</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
