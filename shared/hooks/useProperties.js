import { useState, useEffect } from "react";
import {
  apiGetProperties,
  apiAddProperty,
  apiEditProperty,
  apiDeleteProperty,
  apiToggleVerifyProperty
} from "../services/api";

export const useProperties = () => {
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchProperties = async (filters = {}) => {
    try {
      setLoading(true);
      const res = await apiGetProperties(filters);
      setProperties(res.properties);
      setError(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProperties();
  }, []);

  const addProperty = async (ownerId, propData) => {
    try {
      const res = await apiAddProperty(propData);
      setProperties((prev) => [res.property, ...prev]);
      return res.property;
    } catch (err) {
      setError(err.message);
      throw err;
    }
  };

  const editProperty = async (propertyId, updatedFields) => {
    try {
      const res = await apiEditProperty(propertyId, updatedFields);
      setProperties((prev) =>
        prev.map((p) => (p.id === propertyId ? res.property : p))
      );
      return res.property;
    } catch (err) {
      setError(err.message);
      throw err;
    }
  };

  const deleteProperty = async (propertyId) => {
    try {
      await apiDeleteProperty(propertyId);
      setProperties((prev) => prev.filter((p) => p.id !== propertyId));
    } catch (err) {
      setError(err.message);
      throw err;
    }
  };

  const verifyProperty = async (propertyId, isVerified = true) => {
    try {
      await apiToggleVerifyProperty(propertyId, isVerified);
      setProperties((prev) =>
        prev.map((p) => (p.id === propertyId ? { ...p, isVerified } : p))
      );
    } catch (err) {
      setError(err.message);
      throw err;
    }
  };

  return {
    properties,
    loading,
    error,
    setProperties,
    fetchProperties,
    addProperty,
    editProperty,
    deleteProperty,
    verifyProperty
  };
};
