import { useState, useEffect } from "react";
import {
  apiGetApplications,
  apiApplyForProperty,
  apiUpdateApplicationStatus
} from "../services/api";

export const useApplications = () => {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchApplications = async () => {
    try {
      setLoading(true);
      const res = await apiGetApplications();
      setApplications(res.applications);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchApplications();
  }, []);

  const applyForProperty = async (tenantId, tenantName, propertyId, propertyTitle, ownerId, messageText) => {
    try {
      const res = await apiApplyForProperty({ propertyId, ownerId, message: messageText });
      if (res.success) {
        setApplications((prev) => [res.application, ...prev]);
        return { success: true, application: res.application };
      }
      return { success: false, message: res.message || "Failed to submit application." };
    } catch (err) {
      return { success: false, message: err.message };
    }
  };

  const updateApplicationStatus = async (appId, newStatus, actorName) => {
    try {
      const res = await apiUpdateApplicationStatus(appId, newStatus);
      if (res.success) {
        setApplications((prev) =>
          prev.map((app) => (app.id === appId ? res.application : app))
        );
      }
    } catch (err) {
      console.error("Failed to update application status:", err);
    }
  };

  const cancelApplication = async (appId, tenantName) => {
    await updateApplicationStatus(appId, "cancelled", tenantName);
  };

  return {
    applications,
    loading,
    error,
    applyForProperty,
    updateApplicationStatus,
    cancelApplication,
    fetchApplications
  };
};
