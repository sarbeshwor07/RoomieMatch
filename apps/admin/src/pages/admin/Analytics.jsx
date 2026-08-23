import React, { useState, useEffect } from "react";
import { apiAdminGetStats } from "@shared/services/api";

export const Analytics = () => {
  const [stats, setStats]     = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState("");

  useEffect(() => {
    apiAdminGetStats()
      .then(setStats)
      .catch((err) => setError(err.message || "Failed to load stats."))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24 text-on-surface-variant gap-2">
        <span className="material-symbols-outlined text-[24px] animate-spin">progress_activity</span>
        Loading analytics...
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-error-container/20 border border-error/40 text-error p-4 rounded-xl text-sm flex items-center gap-2">
        <span className="material-symbols-outlined text-sm">warning</span>
        {error}
      </div>
    );
  }

  const totalUsers        = stats?.users?.total ?? 0;
  const verifiedUsers     = stats?.users?.verified ?? 0;
  const totalProperties   = stats?.properties?.total ?? 0;
  const activeProperties  = stats?.properties?.active ?? 0;
  const verifiedProps     = stats?.properties?.verified ?? 0;
  const totalApps         = stats?.applications?.total ?? 0;
  const pendingApps       = stats?.applications?.byStatus?.pending ?? 0;
  const approvedApps      = stats?.applications?.byStatus?.approved ?? 0;

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      <div>
        <h1 className="font-headline-md text-headline-md text-on-surface font-bold">Analytics Reports</h1>
        <p className="font-body-md text-body-md text-on-surface-variant mt-1">
          Monitor registration trends, verification status ratios, and platform growth metrics
        </p>
      </div>

      {/* Numerical Metrics */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6">

        <div className="bg-surface-container-lowest p-6 rounded-xl border border-outline-variant shadow-sm space-y-4">
          <h2 className="font-headline-sm text-headline-sm text-on-surface font-bold">User Registrations</h2>
          <div className="space-y-2 text-body-md text-on-surface-variant">
            <div className="flex justify-between">
              <span>Total Members</span>
              <span className="font-bold text-on-surface">{totalUsers}</span>
            </div>
            <div className="flex justify-between">
              <span>Verified Users</span>
              <span className="font-bold text-on-surface">{verifiedUsers}</span>
            </div>
            <div className="flex justify-between">
              <span>Pending Verifications</span>
              <span className="font-bold text-on-surface">{stats?.verifications?.pending ?? 0}</span>
            </div>
            <div className="flex justify-between pt-2 border-t border-outline-variant/60">
              <span>Verification Rate</span>
              <span className="font-bold text-secondary">
                {Math.round((verifiedUsers / (totalUsers || 1)) * 100)}%
              </span>
            </div>
          </div>

          {/* Simple verification bar */}
          <div className="mt-2">
            <div className="w-full bg-surface-container-high rounded-full h-2">
              <div
                className="bg-secondary h-2 rounded-full transition-all"
                style={{ width: `${Math.round((verifiedUsers / (totalUsers || 1)) * 100)}%` }}
              />
            </div>
          </div>
        </div>

        <div className="bg-surface-container-lowest p-6 rounded-xl border border-outline-variant shadow-sm space-y-4">
          <h2 className="font-headline-sm text-headline-sm text-on-surface font-bold">Listings Performance</h2>
          <div className="space-y-2 text-body-md text-on-surface-variant">
            <div className="flex justify-between">
              <span>Total Listings</span>
              <span className="font-bold text-on-surface">{totalProperties}</span>
            </div>
            <div className="flex justify-between">
              <span>Active Listings</span>
              <span className="font-bold text-on-surface">{activeProperties}</span>
            </div>
            <div className="flex justify-between">
              <span>Verified Properties</span>
              <span className="font-bold text-on-surface">{verifiedProps}</span>
            </div>
            <div className="flex justify-between pt-2 border-t border-outline-variant/60">
              <span>Verification Rate</span>
              <span className="font-bold text-secondary">
                {Math.round((verifiedProps / (totalProperties || 1)) * 100)}%
              </span>
            </div>
          </div>
          <div className="mt-2">
            <div className="w-full bg-surface-container-high rounded-full h-2">
              <div
                className="bg-secondary h-2 rounded-full transition-all"
                style={{ width: `${Math.round((verifiedProps / (totalProperties || 1)) * 100)}%` }}
              />
            </div>
          </div>
        </div>

        <div className="bg-surface-container-lowest p-6 rounded-xl border border-outline-variant shadow-sm space-y-4">
          <h2 className="font-headline-sm text-headline-sm text-on-surface font-bold">Application Funnel</h2>
          <div className="space-y-2 text-body-md text-on-surface-variant">
            <div className="flex justify-between">
              <span>Total Submitted</span>
              <span className="font-bold text-on-surface">{totalApps}</span>
            </div>
            <div className="flex justify-between">
              <span>Approved</span>
              <span className="font-bold text-on-surface">{approvedApps}</span>
            </div>
            <div className="flex justify-between">
              <span>Pending Review</span>
              <span className="font-bold text-on-surface">{pendingApps}</span>
            </div>
            <div className="flex justify-between pt-2 border-t border-outline-variant/60">
              <span>Conversion Rate</span>
              <span className="font-bold text-secondary">
                {Math.round((approvedApps / (totalApps || 1)) * 100)}%
              </span>
            </div>
          </div>
          <div className="mt-2">
            <div className="w-full bg-surface-container-high rounded-full h-2">
              <div
                className="bg-secondary h-2 rounded-full transition-all"
                style={{ width: `${Math.round((approvedApps / (totalApps || 1)) * 100)}%` }}
              />
            </div>
          </div>
        </div>

      </section>

      {/* Role distribution */}
      <section className="bg-surface-container-lowest p-6 rounded-xl border border-outline-variant shadow-sm">
        <h2 className="font-headline-sm text-headline-sm text-on-surface font-bold mb-6">
          User Distribution by Role
        </h2>
        <div className="flex flex-wrap gap-6">
          {Object.entries(stats?.users?.byRole || {}).map(([role, count]) => (
            <div key={role} className="flex items-center gap-3">
              <div className="w-3 h-3 rounded-full bg-primary" />
              <span className="capitalize font-semibold text-on-surface">{role}</span>
              <span className="text-on-surface-variant text-sm font-bold">({count})</span>
            </div>
          ))}
        </div>

        {/* Bar chart — live proportional bars based on real data */}
        <div className="mt-6">
          <div className="h-48 flex items-end gap-4 px-4 pb-0 border-b border-l border-outline-variant">
            {[
              { label: "Users",        val: totalUsers,       color: "bg-primary" },
              { label: "Verified",     val: verifiedUsers,    color: "bg-secondary" },
              { label: "Properties",   val: totalProperties,  color: "bg-tertiary" },
              { label: "Active Props", val: activeProperties, color: "bg-secondary-container" },
              { label: "Applications", val: totalApps,        color: "bg-primary-container" },
              { label: "Approved",     val: approvedApps,     color: "bg-surface-tint" }
            ].map((bar) => {
              const maxVal = Math.max(totalUsers, totalProperties, totalApps, 1);
              const heightPct = Math.max((bar.val / maxVal) * 160, 4);
              return (
                <div key={bar.label} className="flex-1 flex flex-col items-center gap-1 group">
                  <span className="text-[10px] font-bold text-primary opacity-0 group-hover:opacity-100 transition-opacity">
                    {bar.val}
                  </span>
                  <div
                    className={`w-full ${bar.color} hover:opacity-80 transition-opacity rounded-t`}
                    style={{ height: `${heightPct}px` }}
                  />
                  <span className="text-[9px] font-semibold text-outline-variant mt-1 text-center leading-tight">
                    {bar.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </section>

    </div>
  );
};

export default Analytics;
