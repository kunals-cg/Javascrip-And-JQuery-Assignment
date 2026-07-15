/*
 * data.js
 * Single source of initial employee data and shared constants.
 * DRY: centralizes repeated values (keys, defaults, static options).
 */
(function (window) {
  "use strict";

  const employees = [];

  const departments = ["Engineering", "HR", "Finance", "Marketing", "Resource Manager"];

  const STORAGE_KEYS = {
    recentUpdates: "emd_recent_updates"
  };

  const PAGE_SIZE = 10;

  window.EmployeeDashboard = window.EmployeeDashboard || {};
  window.EmployeeDashboard.Data = {
    employees,
    departments,
    STORAGE_KEYS,
    PAGE_SIZE
  };
})(window);
