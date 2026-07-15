/*
 * employee.service.js
 * SRP: owns employee state and CRUD/filter/search/pagination logic.
 * KISS: plain object state + predictable pure array operations.
 */
(function (window) {
  "use strict";

  const { employees: seedEmployees, PAGE_SIZE } = window.EmployeeDashboard.Data;
  const { Storage } = window.EmployeeDashboard;
  const { generateId } = window.EmployeeDashboard.Utils;

  const state = {
    employees: [],
    filters: {
      department: "all"
    },
    search: "",
    page: 1,
    pageSize: PAGE_SIZE
  };

  const loadState = () => {
    // Requirement: do not persist employee records or UI cache state.
    state.employees = [...seedEmployees];
    state.filters = { department: "all" };
    state.search = "";
    state.page = 1;
  };

  const getEmployees = () => [...state.employees];

  const getDepartments = () => {
    return [...new Set(state.employees.map((emp) => emp.department))].sort();
  };

  const getFilteredEmployees = () => {
    const searchTerm = state.search.trim().toLowerCase();

    return state.employees.filter((employee) => {
      const matchesDepartment =
        state.filters.department === "all" ||
        employee.department === state.filters.department;

      const matchesSearch =
        !searchTerm ||
        employee.name.toLowerCase().includes(searchTerm) ||
        employee.email.toLowerCase().includes(searchTerm) ||
        employee.department.toLowerCase().includes(searchTerm);

      return matchesDepartment && matchesSearch;
    });
  };

  const getPagedEmployees = () => {
    const filtered = getFilteredEmployees();
    const start = (state.page - 1) * state.pageSize;
    const end = start + state.pageSize;
    return filtered.slice(start, end);
  };

  const getPagination = () => {
    const totalItems = getFilteredEmployees().length;
    const totalPages = Math.max(1, Math.ceil(totalItems / state.pageSize));

    if (state.page > totalPages) {
      state.page = totalPages;
    }

    return {
      page: state.page,
      pageSize: state.pageSize,
      totalItems,
      totalPages,
      startItem: totalItems === 0 ? 0 : (state.page - 1) * state.pageSize + 1,
      endItem: Math.min(state.page * state.pageSize, totalItems)
    };
  };

  const getStats = () => {
    const totalEmployees = state.employees.length;
    const totalSalary = state.employees.reduce((sum, employee) => sum + Number(employee.salary), 0);
    const averageSalary = totalEmployees === 0 ? 0 : Math.round(totalSalary / totalEmployees);
    const totalDepartments = new Set(state.employees.map((employee) => employee.department)).size;

    return {
      totalEmployees,
      totalSalary,
      averageSalary,
      totalDepartments
    };
  };

  const getDepartmentDistribution = () => {
    const grouped = state.employees.reduce((acc, employee) => {
      const key = employee.department;
      acc[key] = (acc[key] || 0) + 1;
      return acc;
    }, {});

    return Object.entries(grouped)
      .map(([department, count]) => ({
        department,
        count
      }))
      .sort((a, b) => b.count - a.count);
  };

  const getTopEarners = (limit = 5) => {
    return [...state.employees]
      .sort((a, b) => b.salary - a.salary)
      .slice(0, limit);
  };

  const findById = (id) => {
    return state.employees.find((employee) => employee.id === Number(id)) || null;
  };

  const isDuplicateEmail = (email, ignoreId = null) => {
    const normalized = email.trim().toLowerCase();
    return state.employees.some((employee) => {
      if (ignoreId !== null && employee.id === Number(ignoreId)) {
        return false;
      }
      return employee.email.toLowerCase() === normalized;
    });
  };

  const addEmployee = (payload) => {
    const employee = {
      id: generateId(),
      name: payload.name.trim(),
      email: payload.email.trim().toLowerCase(),
      department: payload.department,
      salary: Number(payload.salary),
      joiningDate: payload.joiningDate
    };

    state.employees.push(employee);
    return employee;
  };

  const updateEmployee = (id, payload) => {
    const index = state.employees.findIndex((employee) => employee.id === Number(id));
    if (index === -1) return null;

    state.employees[index] = {
      ...state.employees[index],
      name: payload.name.trim(),
      email: payload.email.trim().toLowerCase(),
      department: payload.department,
      salary: Number(payload.salary),
      joiningDate: payload.joiningDate
    };

    return state.employees[index];
  };

  const deleteEmployee = (id) => {
    const index = state.employees.findIndex((employee) => employee.id === Number(id));
    if (index === -1) return null;
    const [removed] = state.employees.splice(index, 1);
    return removed;
  };

  const setDepartmentFilter = (department) => {
    state.filters.department = department;
    state.page = 1;
  };

  const setSearch = (searchText) => {
    state.search = searchText;
    state.page = 1;
  };

  const setPage = (page) => {
    state.page = Number(page);
  };

  const resetFormState = () => {
    state.page = 1;
  };

  const getState = () => ({
    filters: { ...state.filters },
    search: state.search,
    page: state.page,
    pageSize: state.pageSize
  });

  window.EmployeeDashboard = window.EmployeeDashboard || {};
  window.EmployeeDashboard.EmployeeService = {
    loadState,
    getEmployees,
    getDepartments,
    getFilteredEmployees,
    getPagedEmployees,
    getPagination,
    getStats,
    getDepartmentDistribution,
    getTopEarners,
    findById,
    isDuplicateEmail,
    addEmployee,
    updateEmployee,
    deleteEmployee,
    setDepartmentFilter,
    setSearch,
    setPage,
    resetFormState,
    getState
  };
})(window);
