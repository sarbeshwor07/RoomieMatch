import { useState, useEffect, useContext } from "react";
import { AuthContext } from "../context/AuthContext";
import { apiGetRoommates } from "../services/api";
import { mockRoommates } from "../data/mockRoommates";

export const useRoommates = () => {
  const { currentUser } = useContext(AuthContext);
  const [candidates, setCandidates] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchRoommates = async () => {
      try {
        const res = await apiGetRoommates();
        setCandidates(res.roommates);
      } catch (err) {
        console.error("Failed to fetch roommates:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchRoommates();
  }, []);

  const getCompatibility = (roommateId) => {
    // Check if pre-configured in mockRoommates for demo
    const precomputed = mockRoommates.find(r => r.userId === roommateId);
    if (precomputed) return precomputed;

    // Fallback calculation for dynamically registered users
    if (!currentUser) return { compatibilityScore: 70, matchingPreferences: [], mismatchPreferences: [] };

    const uPref = currentUser.preferences || {};
    const rUser = candidates.find(u => u.id === roommateId);
    const rPref = rUser?.preferences || {};

    let matchCount = 0;
    let totalFields = 0;
    const matchingPreferences = [];
    const mismatchPreferences = [];

    const keys = ["smoke", "pet", "clean", "sleep", "social"];
    keys.forEach(key => {
      totalFields++;
      if (uPref[key] === rPref[key]) {
        matchCount++;
        matchingPreferences.push({
          category: key.charAt(0).toUpperCase() + key.slice(1),
          match: true,
          label: `Both prefer ${uPref[key]} for ${key}`
        });
      } else {
        mismatchPreferences.push({
          category: key.charAt(0).toUpperCase() + key.slice(1),
          match: false,
          label: `Different preference: ${uPref[key]} vs ${rPref[key]}`
        });
      }
    });

    const score = Math.round((matchCount / totalFields) * 100);

    return {
      userId: roommateId,
      compatibilityScore: score,
      matchingPreferences,
      mismatchPreferences,
      breakdown: {
        cleanliness: uPref.clean === rPref.clean ? 100 : 50,
        sleepSchedule: uPref.sleep === rPref.sleep ? 100 : 50,
        socialLife: uPref.social === rPref.social ? 100 : 50,
        hobbiesSharing: 70
      }
    };
  };

  return {
    candidates,
    loading,
    getCompatibility
  };
};
