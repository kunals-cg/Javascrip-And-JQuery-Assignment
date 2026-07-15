/*
 * activity.service.js
 * SRP: manages recent updates feed.
 * Requirement: Local Storage keeps only add/delete updates in arrays.
 */
(function (window) {

  const { Storage } = window.EmployeeDashboard;

  let activities = [];
  let recentUpdates = {
    added: [],
    deleted: []
  };

  const normalizeUpdateStore = (raw) => {
    const safe = raw && typeof raw === "object" ? raw : {};
    return {
      added: Array.isArray(safe.added) ? safe.added : [],
      deleted: Array.isArray(safe.deleted) ? safe.deleted : []
    };
  };

  const mergePersistedUpdatesToFeed = () => {
    activities = [...recentUpdates.added, ...recentUpdates.deleted]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 30);
  };

  const load = () => {
    recentUpdates = normalizeUpdateStore(Storage.readRecentUpdates({ added: [], deleted: [] }));
    mergePersistedUpdatesToFeed();
  };

  const persist = () => {
    Storage.saveRecentUpdates(recentUpdates);
  };

  const getActivities = (limit = 8) => {
    return activities.slice(0, limit);
  };

  const getRelativeTime = (isoDate) => {
    const now = Date.now();
    const then = new Date(isoDate).getTime();
    const minutes = Math.max(1, Math.floor((now - then) / (1000 * 60)));

    if (minutes < 60) return `${minutes} min ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours} hour${hours > 1 ? "s" : ""} ago`;
    const days = Math.floor(hours / 24);
    return `${days} day${days > 1 ? "s" : ""} ago`;
  };

  const addActivity = (message, type = "info") => {
    const item = {
      id: Date.now() + Math.floor(Math.random() * 100),
      message,
      type,
      createdAt: new Date().toISOString()
    };

    activities.unshift(item);
    activities = activities.slice(0, 30);

    // Persist only create/delete updates as requested.
    if (type === "create") {
      recentUpdates.added.unshift(item);
      recentUpdates.added = recentUpdates.added.slice(0, 30);
      persist();
    }

    if (type === "delete") {
      recentUpdates.deleted.unshift(item);
      recentUpdates.deleted = recentUpdates.deleted.slice(0, 30);
      persist();
    }

    return item;
  };

  window.EmployeeDashboard = window.EmployeeDashboard || {};
  window.EmployeeDashboard.ActivityService = {
    load,
    getActivities,
    getRelativeTime,
    addActivity
  };
})(window);
