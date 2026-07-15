/*
 * storage.js
 * SRP: dedicated persistence layer.
 * Requirement: only recent updates are stored in Local Storage.
 */
(function (window) {
  "use strict";

  const { STORAGE_KEYS } = window.EmployeeDashboard.Data;

  const safeParse = (value, fallback) => {
    try {
      return value ? JSON.parse(value) : fallback;
    } catch (error) {
      return fallback;
    }
  };

  const saveLocal = (key, value) => {
    localStorage.setItem(key, JSON.stringify(value));
  };

  const readLocal = (key, fallback) => {
    return safeParse(localStorage.getItem(key), fallback);
  };

  const clearKey = (storage, key) => {
    try {
      storage.removeItem(key);
    } catch (error) {
      // Ignore removal errors to keep boot resilient in restricted environments.
    }
  };

  const Storage = {
    saveRecentUpdates(updates) {
      saveLocal(STORAGE_KEYS.recentUpdates, updates);
    },
    readRecentUpdates(fallback) {
      return readLocal(STORAGE_KEYS.recentUpdates, fallback);
    },
    clearLegacyCache() {
      // Clean up old keys so storage only contains recent updates.
      clearKey(localStorage, "emd_employees");
      clearKey(localStorage, "emd_activities");
      clearKey(sessionStorage, "emd_filters");
      clearKey(sessionStorage, "emd_search");
      clearKey(sessionStorage, "emd_page");
    }
  };

  window.EmployeeDashboard = window.EmployeeDashboard || {};
  window.EmployeeDashboard.Storage = Storage;
})(window);
