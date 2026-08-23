import React, { useState, useEffect } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import Avatar from "@shared/components/common/Avatar";
import Button from "@shared/components/common/Button";
import StatusBadge from "@shared/components/common/StatusBadge";
import {
  apiAdminGetUser,
  apiAdminToggleUserVerification,
  apiAdminDeleteUser
} from "@shared/services/api";

export const UserDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [user, setUser]       = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState("");
  const [busy, setBusy]       = useState(false);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const data = await apiAdminGetUser(id);
        setUser(data.user);
      } catch (err) {
        setError(err.message || "Failed to load user.");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  const handleApprove = async () => {
    setBusy(true);
    try {
      await apiAdminToggleUserVerification(user.id, true);
      setUser((prev) => ({ ...prev, is_verified: 1 }));
      alert("User status set to Verified.");
    } catch (err) {
      alert(err.message || "Failed to verify user.");
    } finally {
      setBusy(false);
    }
  };

  const handleReject = async () => {
    setBusy(true);
    try {
      await apiAdminToggleUserVerification(user.id, false);
      setUser((prev) => ({ ...prev, is_verified: 0 }));
      alert("User verification revoked.");
    } catch (err) {
      alert(err.message || "Failed to revoke verification.");
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm("Delete this user permanently?")) return;
    setBusy(true);
    try {
      await apiAdminDeleteUser(user.id);
      navigate("/admin/users");
    } catch (err) {
      alert(err.message || "Failed to delete user.");
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-xl mx-auto py-12 text-center text-on-surface-variant">
        <span className="material-symbols-outlined text-[48px] animate-spin">progress_activity</span>
        <p className="mt-2">Loading user profile...</p>
      </div>
    );
  }

  if (error || !user) {
    return (
      <div className="max-w-xl mx-auto py-12 text-center bg-surface-container-lowest border rounded-xl">
        <span className="material-symbols-outlined text-[48px] text-error">warning</span>
        <h3 className="font-headline-sm text-headline-sm text-on-surface font-bold mt-2">User Not Found</h3>
        <p className="text-body-md text-on-surface-variant mt-2">{error || "The user you are trying to audit does not exist."}</p>
        <Link to="/admin/users" className="mt-4 inline-block text-primary font-bold hover:underline">
          Back to User Registry
        </Link>
      </div>
    );
  }

  const isVerified = Boolean(user.is_verified);

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <Link
          to="/admin/users"
          className="text-on-surface-variant font-label-md text-label-md hover:text-primary transition-colors flex items-center gap-1 w-fit"
        >
          <span className="material-symbols-outlined text-[18px]">arrow_back</span>
          Back to Users List
        </Link>
      </div>

      {/* User Header */}
      <section className="bg-surface-container-lowest p-6 rounded-xl border border-outline-variant shadow-sm flex flex-col md:flex-row items-center md:items-start gap-6">
        <Avatar src={user.profile_image} name={user.name} size="xxl" />
        <div className="flex-1 text-center md:text-left space-y-2">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h1 className="font-headline-md text-headline-md text-on-surface font-bold">{user.name}</h1>
              <p className="font-body-md text-body-md text-on-surface-variant">
                Account ID: {user.id.toUpperCase()} &bull; Role:{" "}
                <span className="capitalize font-semibold">{user.role}</span>
              </p>
            </div>
            <div className="flex items-center gap-2 flex-wrap justify-center md:justify-end">
              <Button variant="outline" onClick={handleReject} disabled={busy || !isVerified} className="px-4 py-2">
                Revoke Verification
              </Button>
              <Button variant="primary" onClick={handleApprove} disabled={busy || isVerified} className="px-4 py-2">
                {busy ? "Saving..." : "Verify User"}
              </Button>
              {user.role !== "admin" && (
                <Button variant="danger" onClick={handleDelete} disabled={busy} className="px-4 py-2">
                  Delete User
                </Button>
              )}
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-4 justify-center md:justify-start text-label-md text-on-surface-variant font-semibold">
            {user.university && (
              <div className="flex items-center gap-1">
                <span className="material-symbols-outlined text-primary text-[18px]">school</span>
                <span>{user.university}</span>
              </div>
            )}
            {user.major && (
              <div className="flex items-center gap-1">
                <span className="material-symbols-outlined text-primary text-[18px]">menu_book</span>
                <span>{user.major}</span>
              </div>
            )}
            {user.phone && (
              <div className="flex items-center gap-1">
                <span className="material-symbols-outlined text-primary text-[18px]">phone</span>
                <span>{user.phone}</span>
              </div>
            )}
            <div className="flex items-center gap-1">
              <span className="material-symbols-outlined text-primary text-[18px]">mail</span>
              <span>{user.email}</span>
            </div>
          </div>
        </div>
      </section>

      {/* Account Details */}
      <section className="bg-surface-container-lowest p-6 rounded-xl border border-outline-variant shadow-sm space-y-4">
        <h2 className="font-headline-sm text-headline-sm text-on-surface font-bold border-b border-outline-variant/60 pb-3">
          Account Details
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-body-md">
          <div>
            <span className="text-xs text-outline font-semibold uppercase tracking-wider block">Age</span>
            <span className="text-on-surface font-bold">{user.age || "—"}</span>
          </div>
          <div>
            <span className="text-xs text-outline font-semibold uppercase tracking-wider block">Gender</span>
            <span className="text-on-surface font-bold">{user.gender || "—"}</span>
          </div>
          <div>
            <span className="text-xs text-outline font-semibold uppercase tracking-wider block">Budget</span>
            <span className="text-on-surface font-bold">{user.budget || "—"}</span>
          </div>
          <div>
            <span className="text-xs text-outline font-semibold uppercase tracking-wider block">Verified Status</span>
            <StatusBadge status={isVerified ? "verified" : "unverified"} />
          </div>
          <div className="md:col-span-2">
            <span className="text-xs text-outline font-semibold uppercase tracking-wider block">Bio</span>
            <span className="text-on-surface">{user.bio || "No bio provided."}</span>
          </div>
        </div>
      </section>

      {/* Verification Doc */}
      {user.verificationDoc && user.verificationDoc.status !== "Unverified" && (
        <section className="bg-surface-container-lowest p-6 rounded-xl border border-outline-variant shadow-sm space-y-4">
          <div className="flex justify-between items-center pb-3 border-b border-outline-variant/60">
            <h2 className="font-headline-sm text-headline-sm text-on-surface font-bold">Verification Document</h2>
            <StatusBadge status={user.verificationDoc.status?.toLowerCase()} />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-body-md text-on-surface-variant font-medium">
            <div>
              <span className="text-xs text-outline font-semibold uppercase tracking-wider block">Document Type</span>
              <span className="text-on-surface font-bold">{user.verificationDoc.type || "—"}</span>
            </div>
            <div>
              <span className="text-xs text-outline font-semibold uppercase tracking-wider block">Submitted</span>
              <span className="text-on-surface font-bold">
                {user.verificationDoc.submittedAt
                  ? new Date(user.verificationDoc.submittedAt).toLocaleString()
                  : "—"}
              </span>
            </div>
          </div>
        </section>
      )}
    </div>
  );
};

export default UserDetails;
