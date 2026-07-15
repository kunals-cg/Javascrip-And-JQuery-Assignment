/*
 * ui.js
 * SRP: only DOM rendering + DOM event wiring. Business logic stays in services/app.
 * Performance: cache selectors, use DocumentFragment, and update focused sections only.
 */
(function (window) {
  "use strict";

  const { Utils } = window.EmployeeDashboard;

  const dom = {};
  let handlers = {};
  let confirmResolve = null;
  let confirmModalInstance = null;
  let toastCounter = 0;

  const cacheDom = () => {
    dom.statsEmployees = document.getElementById("statEmployees");
    dom.statsTotalSalary = document.getElementById("statTotalSalary");
    dom.statsAverageSalary = document.getElementById("statAverageSalary");
    dom.statsDepartments = document.getElementById("statDepartments");

    dom.searchEmployee = document.getElementById("searchEmployee");
    dom.departmentFilter = document.getElementById("departmentFilter");
    dom.exportCsvBtn = document.getElementById("exportCsvBtn");

    dom.employeeTableBody = document.getElementById("employeeTableBody");
    dom.paginationSummary = document.getElementById("paginationSummary");
    dom.pagination = document.getElementById("pagination");

    dom.employeeForm = document.getElementById("employeeForm");
    dom.employeeId = document.getElementById("employeeId");
    dom.fullName = document.getElementById("fullName");
    dom.email = document.getElementById("email");
    dom.department = document.getElementById("department");
    dom.salary = document.getElementById("salary");
    dom.joiningDate = document.getElementById("joiningDate");
    dom.saveEmployeeBtn = document.getElementById("saveEmployeeBtn");
    dom.resetFormBtn = document.getElementById("resetFormBtn");

    dom.fullNameError = document.getElementById("fullNameError");
    dom.emailError = document.getElementById("emailError");
    dom.departmentError = document.getElementById("departmentError");
    dom.salaryError = document.getElementById("salaryError");
    dom.joiningDateError = document.getElementById("joiningDateError");

    dom.recentActivities = document.getElementById("recentActivities");
    dom.topEarners = document.getElementById("topEarners");
    dom.departmentChart = document.getElementById("departmentChart");

    dom.toastContainer = document.getElementById("toastContainer");
    dom.confirmModal = document.getElementById("confirmModal");
    dom.confirmModalMessage = document.getElementById("confirmModalMessage");
    dom.confirmModalYes = document.getElementById("confirmModalYes");

    confirmModalInstance = new bootstrap.Modal(dom.confirmModal);
  };

  const bindEvents = () => {
    dom.saveEmployeeBtn.addEventListener("click", () => handlers.onSaveEmployee());
    dom.resetFormBtn.addEventListener("click", () => handlers.onResetForm());

    // Debounce requirement: search callback is passed in already debounced from app.js.
    dom.searchEmployee.addEventListener("input", (event) => {
      handlers.onSearch(event.target.value);
    });

    dom.departmentFilter.addEventListener("change", (event) => {
      handlers.onDepartmentFilterChange(event.target.value);
    });

    dom.exportCsvBtn.addEventListener("click", () => handlers.onExportCsv());

    // Event Delegation requirement for Edit/Delete buttons in table rows.
    dom.employeeTableBody.addEventListener("click", (event) => {
      const actionButton = event.target.closest("button[data-action]");
      if (!actionButton) return;
      const action = actionButton.getAttribute("data-action");
      const id = Number(actionButton.getAttribute("data-id"));
      handlers.onTableAction(action, id);
    });

    // Event Delegation requirement for Pagination actions.
    dom.pagination.addEventListener("click", (event) => {
      const pageButton = event.target.closest("button[data-page]");
      if (!pageButton) return;
      handlers.onPageChange(Number(pageButton.getAttribute("data-page")));
    });

    dom.confirmModalYes.addEventListener("click", () => {
      if (confirmResolve) confirmResolve(true);
      confirmResolve = null;
      confirmModalInstance.hide();
    });

    dom.confirmModal.addEventListener("hidden.bs.modal", () => {
      if (confirmResolve) {
        confirmResolve(false);
        confirmResolve = null;
      }
    });
  };

  const populateDepartmentOptions = (departments, selectedFilter = "all", selectedFormValue = "") => {
    const filterOptions = ['<option value="all">All Departments</option>']
      .concat(departments.map((dep) => `<option value="${Utils.escapeHtml(dep)}">${Utils.escapeHtml(dep)}</option>`))
      .join("");

    const formOptions = ['<option value="">Select Department</option>']
      .concat(departments.map((dep) => `<option value="${Utils.escapeHtml(dep)}">${Utils.escapeHtml(dep)}</option>`))
      .join("");

    dom.departmentFilter.innerHTML = filterOptions;
    dom.department.innerHTML = formOptions;

    dom.departmentFilter.value = selectedFilter;
    dom.department.value = selectedFormValue;
  };

  const renderStats = (stats) => {
    dom.statsEmployees.textContent = String(stats.totalEmployees);
    dom.statsTotalSalary.textContent = Utils.formatCurrency(stats.totalSalary);
    dom.statsAverageSalary.textContent = Utils.formatCurrency(stats.averageSalary);
    dom.statsDepartments.textContent = String(stats.totalDepartments);

    // jQuery plugin hook for subtle card update animation.
    if (window.jQuery && window.jQuery.fn.pulseCard) {
      window.jQuery("[data-stat-card]").pulseCard();
    }
  };

  const renderEmployeeTable = (employees, pagination) => {
    dom.employeeTableBody.innerHTML = "";

    if (!employees.length) {
      dom.employeeTableBody.innerHTML = '<tr><td colspan="7" class="text-center text-secondary py-4">No employees found</td></tr>';
      return;
    }

    const fragment = document.createDocumentFragment();

    employees.forEach((employee, index) => {
      const row = document.createElement("tr");
      row.className = "fade-in-up";
      row.innerHTML = `
        <th scope="row">${pagination.startItem + index}</th>
        <td>${Utils.escapeHtml(employee.name)}</td>
        <td>${Utils.escapeHtml(employee.email)}</td>
        <td>${Utils.escapeHtml(employee.department)}</td>
        <td>${Utils.formatCurrency(employee.salary)}</td>
        <td>${Utils.formatDate(employee.joiningDate)}</td>
        <td>
          <div class="d-flex gap-1">
            <button type="button" class="action-btn edit" data-action="edit" data-id="${employee.id}" aria-label="Edit ${Utils.escapeHtml(employee.name)}">
              <i class="bi bi-pencil-square" aria-hidden="true"></i>
            </button>
            <button type="button" class="action-btn delete" data-action="delete" data-id="${employee.id}" aria-label="Delete ${Utils.escapeHtml(employee.name)}">
              <i class="bi bi-trash" aria-hidden="true"></i>
            </button>
          </div>
        </td>
      `;
      fragment.appendChild(row);
    });

    dom.employeeTableBody.appendChild(fragment);
  };

  const renderPagination = (pagination) => {
    const { page, totalPages, totalItems, startItem, endItem } = pagination;
    dom.paginationSummary.textContent = `Showing ${startItem} to ${endItem} of ${totalItems} entries`;

    const buildPageButton = (label, targetPage, disabled = false, active = false) => {
      return `
        <li class="page-item ${disabled ? "disabled" : ""} ${active ? "active" : ""}">
          <button type="button" class="page-link" data-page="${targetPage}" ${disabled ? "disabled" : ""}>${label}</button>
        </li>
      `;
    };

    const pages = [];
    pages.push(buildPageButton("Previous", Math.max(1, page - 1), page === 1));

    for (let p = 1; p <= totalPages; p += 1) {
      pages.push(buildPageButton(String(p), p, false, p === page));
    }

    pages.push(buildPageButton("Next", Math.min(totalPages, page + 1), page === totalPages));
    dom.pagination.innerHTML = pages.join("");
  };

  const renderActivities = (activities) => {
    if (!activities.length) {
      dom.recentActivities.innerHTML = '<li class="list-group-item text-secondary">No recent activities yet.</li>';
      return;
    }

    const fragment = document.createDocumentFragment();

    activities.forEach((activity) => {
      const item = document.createElement("li");
      item.className = "list-group-item d-flex justify-content-between align-items-center gap-2";
      item.innerHTML = `
        <div class="small text-dark"><i class="bi bi-person me-1 text-secondary" aria-hidden="true"></i>${Utils.escapeHtml(activity.message)}</div>
        <small class="text-secondary text-nowrap">${Utils.escapeHtml(activity.relativeTime)}</small>
      `;
      fragment.appendChild(item);
    });

    dom.recentActivities.innerHTML = "";
    dom.recentActivities.appendChild(fragment);
  };

  const renderTopEarners = (employees) => {
    if (!employees.length) {
      dom.topEarners.innerHTML = '<li class="list-group-item text-secondary">No employees available.</li>';
      return;
    }

    const fragment = document.createDocumentFragment();

    employees.forEach((employee) => {
      const initials = employee.name
        .split(" ")
        .map((word) => word[0] || "")
        .join("")
        .slice(0, 2)
        .toUpperCase();

      const item = document.createElement("li");
      item.className = "list-group-item d-flex align-items-center justify-content-between gap-2";
      item.innerHTML = `
        <div class="d-flex align-items-center gap-2">
          <span class="earner-avatar" aria-hidden="true">${Utils.escapeHtml(initials)}</span>
          <div>
            <div class="fw-semibold small">${Utils.escapeHtml(employee.name)}</div>
            <small class="text-secondary">${Utils.escapeHtml(employee.department)}</small>
          </div>
        </div>
        <strong>${Utils.formatCurrency(employee.salary)}</strong>
      `;
      fragment.appendChild(item);
    });

    dom.topEarners.innerHTML = "";
    dom.topEarners.appendChild(fragment);
  };

  const getFormData = () => ({
    id: dom.employeeId.value ? Number(dom.employeeId.value) : null,
    name: dom.fullName.value,
    email: dom.email.value,
    department: dom.department.value,
    salary: dom.salary.value,
    joiningDate: dom.joiningDate.value
  });

  const clearValidation = () => {
    const fields = [
      [dom.fullName, dom.fullNameError],
      [dom.email, dom.emailError],
      [dom.department, dom.departmentError],
      [dom.salary, dom.salaryError],
      [dom.joiningDate, dom.joiningDateError]
    ];

    fields.forEach(([input, errorEl]) => {
      input.classList.remove("is-invalid");
      errorEl.textContent = "";
    });
  };

  const setFieldError = (fieldKey, message) => {
    const map = {
      name: [dom.fullName, dom.fullNameError],
      email: [dom.email, dom.emailError],
      department: [dom.department, dom.departmentError],
      salary: [dom.salary, dom.salaryError],
      joiningDate: [dom.joiningDate, dom.joiningDateError]
    };

    const target = map[fieldKey];
    if (!target) return;

    target[0].classList.add("is-invalid");
    target[1].textContent = message;
  };

  const fillForm = (employee) => {
    dom.employeeId.value = String(employee.id);
    dom.fullName.value = employee.name;
    dom.email.value = employee.email;
    dom.department.value = employee.department;
    dom.salary.value = String(employee.salary);
    dom.joiningDate.value = Utils.formatDateForInput(employee.joiningDate);
    dom.saveEmployeeBtn.innerHTML = '<i class="bi bi-pencil-square me-1" aria-hidden="true"></i>Update Employee';
    dom.fullName.focus();
  };

  const resetForm = () => {
    dom.employeeForm.reset();
    dom.employeeId.value = "";
    clearValidation();
    dom.saveEmployeeBtn.innerHTML = '<i class="bi bi-save2 me-1" aria-hidden="true"></i>Save Employee';
  };

  const setSearchInput = (value) => {
    dom.searchEmployee.value = value;
  };

  const removeToast = (toastEl) => {
    if (!toastEl || toastEl.dataset.removing === "true") return;

    toastEl.dataset.removing = "true";
    toastEl.classList.remove("is-visible");
    toastEl.classList.add("is-hiding");

    window.setTimeout(() => {
      if (toastEl.parentNode) {
        toastEl.parentNode.removeChild(toastEl);
      }
    }, 260);
  };

  const showToast = (message, type) => {
    toastCounter += 1;

    const toastEl = document.createElement("section");
    toastEl.className = `custom-toast custom-toast--${type}`;
    toastEl.setAttribute("role", "status");
    toastEl.setAttribute("aria-live", "polite");
    toastEl.setAttribute("aria-atomic", "true");
    toastEl.dataset.toastId = String(toastCounter);

    const iconClass = type === "success" ? "bi-check-circle-fill" : "bi-exclamation-octagon-fill";
    const title = type === "success" ? "Success" : "Error";

    toastEl.innerHTML = `
      <div class="custom-toast__accent" aria-hidden="true"></div>
      <div class="custom-toast__content">
        <div class="custom-toast__icon" aria-hidden="true">
          <i class="bi ${iconClass}"></i>
        </div>
        <div class="custom-toast__copy">
          <strong class="custom-toast__title">${title}</strong>
          <p class="custom-toast__message mb-0">${Utils.escapeHtml(message)}</p>
        </div>
        <button type="button" class="custom-toast__close" aria-label="Dismiss notification">
          <i class="bi bi-x-lg" aria-hidden="true"></i>
        </button>
      </div>
      <div class="custom-toast__progress" aria-hidden="true"></div>
    `;

    const closeButton = toastEl.querySelector(".custom-toast__close");
    closeButton.addEventListener("click", () => removeToast(toastEl));

    dom.toastContainer.appendChild(toastEl);

    window.requestAnimationFrame(() => {
      toastEl.classList.add("is-visible");
    });

    window.setTimeout(() => removeToast(toastEl), 3200);
  };

  const showSuccess = (message) => showToast(message, "success");
  const showError = (message) => showToast(message, "error");

  const showConfirm = (message) => {
    dom.confirmModalMessage.textContent = message;

    return new Promise((resolve) => {
      confirmResolve = resolve;
      confirmModalInstance.show();
    });
  };

  const init = (passedHandlers) => {
    handlers = passedHandlers;
    cacheDom();
    bindEvents();
  };

  window.EmployeeDashboard = window.EmployeeDashboard || {};
  window.EmployeeDashboard.UI = {
    init,
    populateDepartmentOptions,
    renderStats,
    renderEmployeeTable,
    renderPagination,
    renderActivities,
    renderTopEarners,
    getFormData,
    clearValidation,
    setFieldError,
    fillForm,
    resetForm,
    setSearchInput,
    showSuccess,
    showError,
    showConfirm,
    getChartCanvas: () => dom.departmentChart
  };
})(window);
