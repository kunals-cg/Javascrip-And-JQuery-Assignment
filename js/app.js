/*
 * app.js
 * Composition root for the dashboard.
 * DRY + SRP: each module has one responsibility; app orchestrates flow.
 */
(function (window, $) {
  "use strict";

  const { Data, Utils, EmployeeService, ActivityService, ChartService, UI } = window.EmployeeDashboard;
  const { Storage } = window.EmployeeDashboard;

  // jQuery plugin (requirement) for card update animation.
  (function registerPulsePlugin(jq) {
    if (!jq) return;
    jq.fn.pulseCard = function pulseCard() {
      return this.each(function eachCard() {
        this.classList.remove("pulse-card");
        void this.offsetWidth;
        this.classList.add("pulse-card");
      });
    };
  })($);

  const getAllDepartmentOptions = () => {
    const dynamic = EmployeeService.getDepartments();
    const merged = [...new Set([...Data.departments, ...dynamic])];
    return merged.sort();
  };

  const validateEmployee = (formData) => {
    const errors = {};

    if (!formData.name.trim()) {
      errors.name = "Full Name is required.";
    }

    if (!formData.email.trim()) {
      errors.email = "Email is required.";
    } else if (!Utils.isValidEmail(formData.email.trim())) {
      errors.email = "Please enter a valid email address.";
    } else if (EmployeeService.isDuplicateEmail(formData.email, formData.id)) {
      errors.email = "This email already exists.";
    }

    if (!formData.department) {
      errors.department = "Please select a department.";
    }

    if (!String(formData.salary).trim()) {
      errors.salary = "Salary is required.";
    } else if (!Utils.isPositiveNumber(formData.salary)) {
      errors.salary = "Salary must be a positive number.";
    }

    if (!formData.joiningDate) {
      errors.joiningDate = "Joining Date is required.";
    }

    return errors;
  };

  const renderPrimarySections = () => {
    const stats = EmployeeService.getStats();
    const employees = EmployeeService.getPagedEmployees();
    const pagination = EmployeeService.getPagination();
    const topEarners = EmployeeService.getTopEarners(5);

    UI.renderStats(stats);
    UI.renderEmployeeTable(employees, pagination);
    UI.renderPagination(pagination);
    UI.renderTopEarners(topEarners);

    const activities = ActivityService.getActivities(8).map((activity) => ({
      ...activity,
      relativeTime: ActivityService.getRelativeTime(activity.createdAt)
    }));
    UI.renderActivities(activities);

    const distribution = EmployeeService.getDepartmentDistribution();
    ChartService.createOrUpdateDepartmentChart(UI.getChartCanvas(), distribution);
  };

  const renderDepartmentControls = () => {
    const state = EmployeeService.getState();
    UI.populateDepartmentOptions(getAllDepartmentOptions(), state.filters.department);
  };

  const refreshDashboard = () => {
    renderDepartmentControls();
    renderPrimarySections();
  };

  const handleSaveEmployee = () => {
    UI.clearValidation();
    const formData = UI.getFormData();
    const errors = validateEmployee(formData);

    if (Object.keys(errors).length > 0) {
      Object.entries(errors).forEach(([field, message]) => UI.setFieldError(field, message));
      UI.showError("Please fix validation errors before saving.");
      return;
    }

    if (formData.id) {
      const updated = EmployeeService.updateEmployee(formData.id, formData);
      if (!updated) {
        UI.showError("Employee not found for update.");
        return;
      }

      ActivityService.addActivity(`Updated employee ${updated.name}`, "update");
      UI.showSuccess("Employee updated successfully.");
    } else {
      const created = EmployeeService.addEmployee(formData);
      ActivityService.addActivity(`Added new employee ${created.name}`, "create");
      UI.showSuccess("Employee added successfully.");
    }

    UI.resetForm();
    EmployeeService.resetFormState();
    refreshDashboard();
  };

  const handleResetForm = () => {
    UI.resetForm();
  };

  const handleSearch = Utils.debounce((searchText) => {
    EmployeeService.setSearch(searchText);
    renderPrimarySections();
  }, 300);

  const handleDepartmentFilterChange = (department) => {
    EmployeeService.setDepartmentFilter(department);
    renderPrimarySections();
  };

  const handlePageChange = (page) => {
    EmployeeService.setPage(page);
    renderPrimarySections();
  };

  const handleExportCsv = () => {
    const filtered = EmployeeService.getFilteredEmployees();

    if (!filtered.length) {
      UI.showError("No employee data available for export.");
      return;
    }

    const csv = Utils.toCSV(filtered);
    const fileName = `employees-${new Date().toISOString().slice(0, 10)}.csv`;
    Utils.downloadTextFile(csv, fileName, "text/csv;charset=utf-8;");

    ActivityService.addActivity("Exported employee list as CSV", "export");
    renderPrimarySections();
    UI.showSuccess("CSV exported successfully.");
  };

  const handleTableAction = async (action, id) => {
    if (action === "edit") {
      const employee = EmployeeService.findById(id);
      if (!employee) {
        UI.showError("Employee not found.");
        return;
      }
      UI.fillForm(employee);
      return;
    }

    if (action === "delete") {
      const employee = EmployeeService.findById(id);
      if (!employee) {
        UI.showError("Employee not found.");
        return;
      }

      const isConfirmed = await UI.showConfirm(`Delete employee ${employee.name}?`);
      if (!isConfirmed) return;

      const removed = EmployeeService.deleteEmployee(id);
      if (!removed) {
        UI.showError("Unable to delete employee.");
        return;
      }

      ActivityService.addActivity(`Deleted employee ${removed.name}`, "delete");
      refreshDashboard();
      UI.showSuccess("Employee deleted successfully.");
    }
  };

  const hydrateSessionState = () => {
    const state = EmployeeService.getState();
    UI.setSearchInput(state.search || "");
  };

  const init = () => {
    Storage.clearLegacyCache();
    EmployeeService.loadState();
    ActivityService.load();

    UI.init({
      onSaveEmployee: handleSaveEmployee,
      onResetForm: handleResetForm,
      onSearch: handleSearch,
      onDepartmentFilterChange: handleDepartmentFilterChange,
      onPageChange: handlePageChange,
      onExportCsv: handleExportCsv,
      onTableAction: handleTableAction
    });

    hydrateSessionState();

    if (ActivityService.getActivities(1).length === 0) {
      ActivityService.addActivity("Dashboard initialized", "info");
    }

    refreshDashboard();
  };

  document.addEventListener("DOMContentLoaded", init);
})(window, window.jQuery);
