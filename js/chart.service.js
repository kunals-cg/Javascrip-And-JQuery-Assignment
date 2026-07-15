/*
 * chart.service.js
 * SRP: all Chart.js interactions are isolated here.
 */
(function (window) {
  "use strict";

  let departmentChart = null;

  const colors = ["#2f80ed", "#27ae60", "#f2c94c", "#9b51e0", "#eb5757", "#95a5a6"];

  const createOrUpdateDepartmentChart = (canvasEl, dataset) => {
    const labels = dataset.map((item) => item.department);
    const values = dataset.map((item) => item.count);

    if (departmentChart) {
      departmentChart.data.labels = labels;
      departmentChart.data.datasets[0].data = values;
      departmentChart.update();
      return departmentChart;
    }

    departmentChart = new Chart(canvasEl, {
      type: "doughnut",
      data: {
        labels,
        datasets: [{
          data: values,
          backgroundColor: colors,
          borderWidth: 2,
          borderColor: "#fff"
        }]
      },
      options: {
        maintainAspectRatio: false,
        cutout: "62%",
        plugins: {
          legend: {
            position: "right",
            labels: {
              boxWidth: 12,
              usePointStyle: true,
              pointStyle: "circle"
            }
          }
        }
      }
    });

    return departmentChart;
  };

  window.EmployeeDashboard = window.EmployeeDashboard || {};
  window.EmployeeDashboard.ChartService = {
    createOrUpdateDepartmentChart
  };
})(window);
