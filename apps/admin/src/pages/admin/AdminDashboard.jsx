import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useProperties } from "@shared/hooks/useProperties";
import StatusBadge from "@shared/components/common/StatusBadge";
import Button from "@shared/components/common/Button";
import {
  apiAdminGetStats,
  apiListPendingVerifications,
  apiApproveVerification,
  apiToggleVerifyProperty
} from "@shared/services/api";

export const AdminDashboard = () => {
  const { properties, verifyProperty } = useProperties();

  const [stats, setStats]                   = useState(null);
  const [statsLoading, setStatsLoading]     = useState(true);
  const [pendingVerifs, setPendingVerifs]   = useState([]);
  const [verificLoading, setVerifLoading]   = useState(true);
  const [actionId, setActionId]             = useState(null);

  // Load stats
  useEffect(() => {
    apiAdminGetStats()
      .then(setStats)
      .catch(() => {})
      .finally(() => setStatsLoading(false));
  }, []);

  // Load pending verifications
  useEffect(() => {
    apiListPendingVerifications()
      .then((data) => setPendingVerifs(data.verifications || []))
      .catch(() => {})
      .finally(() => setVerifLoading(false));
  }, []);

  const handleApproveVerif = async (userId, userName) => {
    setActionId(userId);
    try {
      await apiApproveVerification(userId);
      setPendingVerifs((prev) => prev.filter((v) => v.user_id !== userId));
      // Refresh stats
      apiAdminGetStats().then(setStats).catch(() => {});
    } catch (err) {
      alert(err.message || "Failed to approve.");
    } finally {
      setActionId(null);
    }
  };

  // Pending properties (unverified active listings)
  const pendingProps = properties.filter((p) => !p.isVerified && p.status === "active");

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      <div>
        <h1 className="font-headline-md text-headline-md text-on-surface">Platform Control Center</h1>
        <p className="font-body-md text-body-md text-on-surface-variant mt-1">
          System Overview &bull; Administrative Operations
        </p>
      </div>

      {/* Metrics Grid */}
      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-surface-container-lowest p-6 rounded-xl border border-outline-variant shadow-sm relative overflow-hidden">
          <div className="absolute -right-4 -top-4 w-20 h-20 bg-primary/5 rounded-full" />
          <h3 className="font-label-md text-label-md text-on-surface-variant">Total Members</h3>
          <p className="font-headline-lg text-headline-lg text-on-surface font-bold mt-2">
            {statsLoading ? "—" : stats?.users?.total ?? "—"}
          </p>
          <div className="text-xs text-outline font-semibold mt-1">
            {statsLoading ? "Loading..." : `${stats?.users?.verified ?? 0} Verified`}
          </div>
        </div>

        <div className="bg-surface-container-lowest p-6 rounded-xl border border-outline-variant shadow-sm relative overflow-hidden">
          <div className="absolute -right-4 -top-4 w-20 h-20 bg-secondary/5 rounded-full" />
          <h3 className="font-label-md text-label-md text-on-surface-variant">Active Listings</h3>
          <p className="font-headline-lg text-headline-lg text-on-surface font-bold mt-2">
            {statsLoading ? "—" : stats?.properties?.active ?? "—"}
          </p>
          <div className="text-xs text-outline font-semibold mt-1">
            {statsLoading ? "Loading..." : `${stats?.properties?.verified ?? 0} Verified Units`}
          </div>
        </div>

        <div className="bg-surface-container-lowest p-6 rounded-xl border border-outline-variant shadow-sm relative overflow-hidden">
          <div className="absolute -right-4 -top-4 w-20 h-20 bg-tertiary/5 rounded-full" />
          <h3 className="font-label-md text-label-md text-on-surface-variant">Verifications Pending</h3>
          <p className="font-headline-lg text-headline-lg text-primary font-bold mt-2">
            {statsLoading ? "—" : (stats?.verifications?.pending ?? 0) + pendingProps.length}
          </p>
          <div className="text-xs text-outline font-semibold mt-1">
            {statsLoading ? "Loading..." : `${stats?.verifications?.pending ?? 0} Profiles · ${pendingProps.length} Properties`}
          </div>
        </div>

        <div className="bg-surface-container-lowest p-6 rounded-xl border border-outline-variant shadow-sm relative overflow-hidden">
          <div className="absolute -right-4 -top-4 w-20 h-20 bg-error/5 rounded-full" />
          <h3 className="font-label-md text-label-md text-on-surface-variant">Applications</h3>
          <p className="font-headline-lg text-headline-lg text-on-surface font-bold mt-2">
            {statsLoading ? "—" : stats?.applications?.total ?? "—"}
          </p>
          <div className="text-xs text-outline font-semibold mt-1">
            {statsLoading ? "Loading..." : `${stats?.applications?.byStatus?.pending ?? 0} Pending Review`}
          </div>
        </div>
      </section>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* Verification Queue */}
        <section className="bg-surface-container-lowest p-6 rounded-xl border border-outline-variant shadow-sm">
          <div className="flex justify-between items-center mb-6">
            <h2 className="font-headline-sm text-headline-sm text-on-surface">
              Pending Verifications Queue
            </h2>
            <Link to="/admin/verifications" className="text-primary font-label-md text-label-md hover:underline font-bold flex items-center gap-0.5">
              Manage Queue
              <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
            </Link>
          </div>

          <div className="space-y-4">
            {verificLoading ? (
              <p className="text-sm text-on-surface-variant flex items-center gap-2 py-4">
                <span className="material-symbols-outlined text-[16px] animate-spin">progress_activity</span>
                Loading...
              </p>
            ) : pendingVerifs.length === 0 ? (
              <p className="text-body-md text-on-surface-variant text-center py-6">
                All profile verifications have been processed!
              </p>
            ) : (
              pendingVerifs.slice(0, 3).map((v) => (
                <div
                  key={v.id}
                  className="bg-surface p-4 rounded-xl border border-outline-variant flex justify-between items-center gap-4"
                >
                  <div>
                    <h4 className="font-label-md text-label-md text-on-surface font-bold">{v.name}</h4>
                    <p className="text-xs text-outline font-semibold capitalize">
                      {v.role} &bull; {v.document_type}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Link
                      to={`/admin/users/${v.user_id}`}
                      className="px-3 py-1.5 border border-outline text-primary font-label-sm text-label-sm rounded-lg hover:bg-surface-container-low transition-colors font-bold"
                    >
                      Audit
                    </Link>
                    <Button
                      variant="primary"
                      onClick={() => handleApproveVerif(v.user_id, v.name)}
                      disabled={actionId === v.user_id}
                      className="px-3 py-1.5 text-xs"
                    >
                      {actionId === v.user_id ? "..." : "Approve"}
                    </Button>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        {/* Unverified Properties */}
        <section className="bg-surface-container-lowest p-6 rounded-xl border border-outline-variant shadow-sm">
          <div className="flex justify-between items-center mb-6">
            <h2 className="font-headline-sm text-headline-sm text-on-surface">
              Properties Awaiting Approval
            </h2>
            <Link to="/admin/properties" className="text-primary font-label-md text-label-md hover:underline font-bold flex items-center gap-0.5">
              View All
              <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
            </Link>
          </div>

          <div className="space-y-4">
            {pendingProps.length === 0 ? (
              <p className="text-body-md text-on-surface-variant text-center py-6">
                All listings have been reviewed!
              </p>
            ) : (
              pendingProps.slice(0, 3).map((p) => (
                <div
                  key={p.id}
                  className="bg-surface p-4 rounded-xl border border-outline-variant flex justify-between items-center gap-4"
                >
                  <div className="min-w-0 flex-1">
                    <h4 className="font-label-md text-label-md text-on-surface font-bold truncate">{p.title}</h4>
                    <p className="text-xs text-outline font-semibold">
                      ${p.price}/mo &bull; {p.bedrooms}bd {p.bathrooms}ba
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Link
                      to={`/admin/properties/${p.id}`}
                      className="px-3 py-1.5 border border-outline text-primary font-label-sm text-label-sm rounded-lg hover:bg-surface-container-low transition-colors font-bold"
                    >
                      Review
                    </Link>
                    <Button
                      variant="primary"
                      onClick={() => verifyProperty(p.id, true)}
                      className="px-3 py-1.5 text-xs"
                    >
                      Approve
                    </Button>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

      </div>
    </div>
  );
};

export default AdminDashboard;
