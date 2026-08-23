import React, { useState } from "react";
import { Link } from "react-router-dom";
import { useProperties } from "@shared/hooks/useProperties";
import Input from "@shared/components/common/Input";
import StatusBadge from "@shared/components/common/StatusBadge";

export const PropertyManagement = () => {
  const { properties, loading, error, deleteProperty, verifyProperty } = useProperties();
  const [search, setSearch] = useState("");
  const [actionId, setActionId] = useState(null);

  const handleDelete = async (propId) => {
    if (!window.confirm("Remove this property listing permanently?")) return;
    setActionId(propId);
    try {
      await deleteProperty(propId);
    } catch (err) {
      alert(err.message || "Failed to delete property.");
    } finally {
      setActionId(null);
    }
  };

  const handleToggleVerify = async (propId, currentlyVerified) => {
    setActionId(propId);
    try {
      await verifyProperty(propId, !currentlyVerified);
    } catch (err) {
      alert(err.message || "Failed to update verification.");
    } finally {
      setActionId(null);
    }
  };

  const filteredProps = properties.filter((p) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      p.title.toLowerCase().includes(q) ||
      p.address.toLowerCase().includes(q) ||
      (p.city || "").toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div>
        <h1 className="font-headline-md text-headline-md text-on-surface font-bold">Property Registry</h1>
        <p className="font-body-md text-body-md text-on-surface-variant mt-1">
          Review, approve, and audit property listings submitted by landlords
        </p>
      </div>

      {/* Filter */}
      <section className="bg-surface-container-lowest p-6 rounded-xl border border-outline-variant shadow-sm flex gap-4">
        <Input
          placeholder="Search properties by title, address, or city..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          icon="search"
          containerClassName="flex-1"
        />
      </section>

      {error && (
        <div className="bg-error-container/20 border border-error/40 text-error p-3 rounded-lg text-sm flex items-center gap-2">
          <span className="material-symbols-outlined text-sm">warning</span>
          {error}
        </div>
      )}

      {/* Registry Table */}
      <div className="bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-outline-variant/60">
            <thead className="bg-surface-container-low text-label-md font-label-md text-on-surface-variant uppercase tracking-wider text-left">
              <tr>
                <th className="px-6 py-4">Listing Details</th>
                <th className="px-6 py-4">Address</th>
                <th className="px-6 py-4">Rent Price</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4">Verified</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/60 bg-surface-container-lowest font-body-md text-body-md text-on-surface">
              {loading ? (
                <tr>
                  <td colSpan="6" className="px-6 py-8 text-center text-on-surface-variant">
                    <span className="material-symbols-outlined text-[18px] animate-spin mr-2">progress_activity</span>
                    Loading properties...
                  </td>
                </tr>
              ) : filteredProps.length === 0 ? (
                <tr>
                  <td colSpan="6" className="px-6 py-8 text-center text-on-surface-variant">
                    No properties found.
                  </td>
                </tr>
              ) : (
                filteredProps.map((p) => {
                  const busy = actionId === p.id;
                  const primaryImage = Array.isArray(p.images) ? p.images[0] : null;
                  return (
                    <tr key={p.id} className="hover:bg-surface-container/20">
                      <td className="px-6 py-4">
                        <Link to={`/admin/properties/${p.id}`} className="flex items-center gap-3 hover:opacity-80">
                          {primaryImage && (
                            <img
                              src={primaryImage}
                              alt={p.title}
                              className="w-12 h-10 object-cover rounded border border-outline-variant/60 shrink-0"
                            />
                          )}
                          <div>
                            <span className="font-bold block truncate max-w-xs">{p.title}</span>
                            <span className="text-xs text-outline font-semibold">
                              Owner ID: {(p.ownerId || "").toUpperCase()}
                            </span>
                          </div>
                        </Link>
                      </td>
                      <td className="px-6 py-4 text-on-surface-variant truncate max-w-xs">{p.address}</td>
                      <td className="px-6 py-4 font-bold text-primary">${p.price}/mo</td>
                      <td className="px-6 py-4">
                        <StatusBadge status={p.status} />
                      </td>
                      <td className="px-6 py-4">
                        <StatusBadge status={p.isVerified ? "verified" : "unverified"} />
                      </td>
                      <td className="px-6 py-4 text-right space-x-2">
                        <button
                          onClick={() => handleToggleVerify(p.id, p.isVerified)}
                          disabled={busy}
                          className={`px-3 py-1.5 border rounded-lg text-xs font-bold transition-all disabled:opacity-50 ${
                            p.isVerified
                              ? "border-outline text-outline hover:bg-surface-container-high"
                              : "border-primary text-primary hover:bg-primary-container/10"
                          }`}
                        >
                          {busy ? "..." : p.isVerified ? "Revoke" : "Approve"}
                        </button>
                        <button
                          onClick={() => handleDelete(p.id)}
                          disabled={busy}
                          className="px-3 py-1.5 border border-error/40 text-error rounded-lg text-xs font-bold hover:bg-error-container/10 transition-colors disabled:opacity-50"
                        >
                          {busy ? "..." : "Delete"}
                        </button>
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

export default PropertyManagement;
