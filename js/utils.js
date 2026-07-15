// This file contains all the small utility functions that are used across the application. These functions are designed to be reusable and modular, providing common functionalities such as formatting, validation, and data manipulation.
// Along with the Validations for the ElementInternals, and all other entires
(function (window) {

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0
    }).format(amount);
  };

  const formatDate = (dateString) => {
    if (!dateString) return "-";
    const date = new Date(dateString + "T00:00:00");
    return date.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric"
    });
  };

  const formatDateForInput = (dateString) => {
    if (!dateString) return "";
    const date = new Date(dateString + "T00:00:00");
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  };

  const debounce = (fn, delay = 500) => {
    let timer;
    return function debounced(...args) {
      clearTimeout(timer);
      timer = setTimeout(() => fn.apply(this, args), delay);
    };
  };

  const escapeHtml = (unsafe) => {
    return String(unsafe)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/\"/g, "&quot;")
      .replace(/'/g, "&#039;");
  };

  const isValidEmail = (email) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  };

  const isPositiveNumber = (value) => {
    return Number(value) > 0;
  };

  const generateId = () => {
    return Date.now() + Math.floor(Math.random() * 1000);
  };

  const toCSV = (rows) => {
    const headers = ["Id", "Name", "Email", "Department", "Salary", "Joining Date"];
    const escapeCSV = (value) => `"${String(value).replace(/\"/g, "\"\"")}"`;

    const body = rows.map((row) => [
      row.id,
      row.name,
      row.email,
      row.department,
      row.salary,
      row.joiningDate
    ].map(escapeCSV).join(","));

    return [headers.join(","), ...body].join("\n");
  };

  const downloadTextFile = (content, fileName, mimeType = "text/plain") => {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = fileName;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
  };

  window.EmployeeDashboard = window.EmployeeDashboard || {};
  window.EmployeeDashboard.Utils = {
    formatCurrency,
    formatDate,
    formatDateForInput,
    debounce,
    escapeHtml,
    isValidEmail,
    isPositiveNumber,
    generateId,
    toCSV,
    downloadTextFile
  };
})(window);
