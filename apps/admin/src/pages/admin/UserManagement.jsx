import React, { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import Input from "@shared/components/common/Input";
import Select from "@shared/components/common/Select";
import StatusBadge from "@shared/components/common/StatusBadge";
import Avatar from "@shared/components/common/Avatar";
import {
  apiAdminGetUsers,
  apiAdminDeleteUser,
  apiAdminToggleUserVerification
} from "@shared/services/api";

export const UserManagement = () => {
  const [users, setUsers]         = useState([]);
  const [loading, setLoading]     = useState(true);
  const [error, setError]         = useState("");
  const [search, setSearch]       = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [actionId, setActionId]   = useState(null); // tracks which row is mid-action

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await apiAdminGetUsers({ search, role: roleFilter });
      setUsers(data.users);
    } catch (err) {
      setError(err.message || "Failed to load users.");
    } finally {
      setLoading(false);
    }
  }, [search, roleFilter]);

  // Debounce search so we don't fire on every keystroke
  useEffect(() => {
    const t = setTimeout(fetchUsers, 300);
    return () => clearTimeout(t);
  }, [fetchUsers]);

  const handleDeleteUser = async (userId) => {
    if (!window.confirm("Delete this user? This will permanently remove all their data and listings.")) return;
    setActionId(userId);
    try {
      await apiAdminDeleteUser(userId);
      setUsers((prev) => prev.filter((u) => u.id !== userId));
    } catch (err) {
      alert(err.message || "Failed to delete user.");
    } finally {
      setActionId(null);
    }
  };

  const handleToggleVerification = async (userId, currentlyVerified) => {
    setActionId(userId);
    try {
      await apiAdminToggleUserVerification(userId, !currentlyVerified);
      setUsers((prev) =>
        prev.map((u) =>
          u.id === userId
            ? {
                ...u,
                is_verified: !currentlyVerified ? 1 : 0,
                verificationDoc: {
                  ...u.verificationDoc,
                  status: !currentlyVerified ? "Verified" : "Unverified"
                }
              }
            : u
        )
      );
    } catch (err) {
      alert(err.message || "Failed to update verification.");
    } finally {
      setActionId(null);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div>
        <h1 className="font-headline-md text-headline-md text-on-surface font-bold">User Management</h1>
        <p className="font-body-md text-body-md text-on-surface-variant mt-1">
          Review, approve, and audit student and landlord member profiles
        </p>
      </div>

      {/* Filters */}
      <section className="bg-surface-container-lowest p-6 rounded-xl border border-outline-variant shadow-sm flex flex-col md:flex-row gap-4">
        <Input
          placeholder="Search name, email address..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          icon="search"
          containerClassName="flex-1"
        />
        <div className="w-52 shrink-0">
          <Select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            options={[
              { value: "", label: "All Roles" },
              { value: "user", label: "User" },
              { value: "admin", label: "Administrator" }
            ]}
          />
        </div>
      </section>

      {error && (
        <div className="bg-error-container/20 border border-error/40 text-error p-3 rounded-lg text-sm flex items-center gap-2">
          <span className="material-symbols-outlined text-sm">warning</span>
          {error}
        </div>
      )}

      {/* User Table */}
      <div className="bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-outline-variant/60">
            <thead className="bg-surface-container-low text-label-md font-label-md text-on-surface-variant uppercase tracking-wider text-left">
              <tr>
                <th className="px-6 py-4">User Details</th>
                <th className="px-6 py-4">Email</th>
                <th className="px-6 py-4">Role</th>
                <th className="px-6 py-4">Verification</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/60 bg-surface-container-lowest font-body-md text-body-md text-on-surface">
              {loading ? (
                <tr>
                  <td colSpan="5" className="px-6 py-8 text-center text-on-surface-variant">
                    <span className="material-symbols-outlined text-[18px] animate-spin mr-2">progress_activity</span>
                    Loading users...
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan="5" className="px-6 py-8 text-center text-on-surface-variant">
                    No users match your search.
                  </td>
                </tr>
              ) : (
                users.map((user) => {
                  const isVerified = Boolean(user.is_verified);
                  const busy = actionId === user.id;
                  return (
                    <tr key={user.id} className="hover:bg-surface-container/20">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <Avatar src={user.profile_image} name={user.name} size="sm" />
                          <div>
                            <span className="font-bold block">{user.name}</span>
                            <span className="text-xs text-outline font-semibold">ID: {user.id.toUpperCase()}</span>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-on-surface-variant">{user.email}</td>
                      <td className="px-6 py-4 capitalize font-semibold">{user.role}</td>
                      <td className="px-6 py-4">
                        <StatusBadge status={isVerified ? "verified" : (user.verificationDoc?.status?.toLowerCase() || "unverified")} />
                      </td>
                      <td className="px-6 py-4 text-right space-x-2">
                        <Link
                          to={`/admin/users/${user.id}`}
                          className="px-3 py-1.5 border border-outline-variant text-on-surface-variant rounded-lg text-xs font-bold hover:bg-surface-container-low transition-colors inline-block"
                        >
                          View
                        </Link>
                        <button
                          onClick={() => handleToggleVerification(user.id, isVerified)}
                          disabled={busy}
                          className={`px-3 py-1.5 border rounded-lg text-xs font-bold transition-all disabled:opacity-50 ${
                            isVerified
                              ? "border-outline text-outline hover:bg-surface-container-high"
                              : "border-primary text-primary hover:bg-primary-container/10"
                          }`}
                        >
                          {busy ? "..." : isVerified ? "Revoke" : "Verify"}
                        </button>
                        {user.role !== "admin" && (
                          <button
                            onClick={() => handleDeleteUser(user.id)}
                            disabled={busy}
                            className="px-3 py-1.5 border border-error/40 text-error rounded-lg text-xs font-bold hover:bg-error-container/10 transition-colors disabled:opacity-50"
                          >
                            {busy ? "..." : "Delete"}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default UserManagement;
