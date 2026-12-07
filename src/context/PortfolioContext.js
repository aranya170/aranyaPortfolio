import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { api } from "../services/api";
import defaultPortfolio from "../data/defaultPortfolio.json";

// Built-in copy shown until the API answers. Generated from server/db/seedContent.json
// by `npm run sync-defaults`, so it matches what a freshly seeded database serves.
const initialDefaultData = defaultPortfolio;

const CACHE_KEY = "portfolio_cache_v3";

// Last good API response, so returning visitors see real content instantly
// while the (sometimes sleeping) Render backend wakes up.
const readCache = () => {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    return null;
  }
};

const writeCache = (data) => {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(data));
  } catch (e) {
    // Storage full or blocked (private mode): the cache is only a nicety
  }
};

const mergeWithDefaults = (data, prev) => ({
  ...prev,
  siteProfile: data.siteProfile || prev.siteProfile,
  about: data.about || prev.about,
  projects:
    data.projects && Object.keys(data.projects).length > 0 ? data.projects : prev.projects,
  experiences:
    data.experiences && data.experiences.length > 0 ? data.experiences : prev.experiences,
  timeline: data.timeline && data.timeline.length > 0 ? data.timeline : prev.timeline,
  techStack: data.techStack && data.techStack.length > 0 ? data.techStack : prev.techStack,
  settings: data.settings || prev.settings,
});

const PortfolioContext = createContext({
  portfolio: initialDefaultData,
  loading: true,
  // "default" (built-in copy), "cache" (last visit) or "live" (fresh from the API)
  dataSource: "default",
  isBackendOnline: false,
  refreshPortfolio: () => {},
});

export const PortfolioProvider = ({ children }) => {
  const [cached] = useState(readCache);
  const [portfolio, setPortfolio] = useState(() =>
    cached ? mergeWithDefaults(cached, initialDefaultData) : initialDefaultData
  );
  const [dataSource, setDataSource] = useState(cached ? "cache" : "default");
  const [loading, setLoading] = useState(true);
  const [isBackendOnline, setIsBackendOnline] = useState(false);

  const fetchPortfolioData = useCallback(async () => {
    try {
      const res = await api.getPortfolio();
      if (res && res.success && res.data) {
        setPortfolio((prev) => mergeWithDefaults(res.data, prev));
        writeCache(res.data);
        setDataSource("live");
        setIsBackendOnline(true);
      }
    } catch (err) {
      console.warn("Using default portfolio state due to:", err.message);
      setIsBackendOnline(false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPortfolioData();
  }, [fetchPortfolioData]);

  return (
    <PortfolioContext.Provider
      value={{
        portfolio,
        loading,
        dataSource,
        isBackendOnline,
        refreshPortfolio: fetchPortfolioData,
      }}
    >
      {children}
    </PortfolioContext.Provider>
  );
};

export const usePortfolio = () => useContext(PortfolioContext);

export default PortfolioContext;
