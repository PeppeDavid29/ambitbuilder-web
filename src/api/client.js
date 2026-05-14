// import axios from "axios";

// const BASE = import.meta.env.VITE_API_URL ?? "";
// const client = axios.create({ baseURL: BASE });

// client.interceptors.request.use((config) => {
//   const token = localStorage.getItem("access_token");
//   if (token) config.headers.Authorization = `Bearer ${token}`;
//   return config;
// });

// client.interceptors.response.use(
//   (res) => res,
//   async (err) => {
//     const original = err.config;
//     if (err.response?.status === 401 && !original._retry) {
//       original._retry = true;
//       try {
//         const refresh = localStorage.getItem("refresh_token");
//         const { data } = await axios.post(`${BASE}/api/auth/refresh`, { refresh_token: refresh });
//         localStorage.setItem("access_token", data.access_token);
//         localStorage.setItem("refresh_token", data.refresh_token);
//         original.headers.Authorization = `Bearer ${data.access_token}`;
//         return client(original);
//       } catch {
//         localStorage.clear();
//         window.location.href = "/login";
//       }
//     }
//     return Promise.reject(err);
//   }
// );

// const api = {
//   // Auth
//   login: (email, password) => client.post("/api/auth/login", { email, password }),
//   register: (data) => client.post("/api/auth/register", data),
//   me: () => client.get("/api/auth/me"),
//   updateMe: (data) => client.patch("/api/auth/me", data),
//   logout: () => { localStorage.clear(); window.location.href = "/login"; },

//   // Users
//   getUsers: () => client.get("/api/users/"),
//   updateUser: (id, data) => client.patch(`/api/users/${id}`, data),

//   // Dashboard
//   dashboard: () => client.get("/api/projects/dashboard"),

//   // Projects
//   getProjects: (params) => client.get("/api/projects/", { params }),
//   getProject: (id) => client.get(`/api/projects/${id}`),
//   createProject: (data) => client.post("/api/projects/", data),
//   updateProject: (id, data) => client.patch(`/api/projects/${id}`, data),
//   assignEngineerToProject: (projectId, engineerId) => client.post(`/api/projects/${projectId}/engineers/${engineerId}`),
//   unassignEngineerFromProject: (projectId, engineerId) => client.delete(`/api/projects/${projectId}/engineers/${engineerId}`),
//   getProjectEngineers: (projectId) => client.get(`/api/projects/${projectId}/engineers`),
//   deleteProject: (id) => client.delete(`/api/projects/${id}`),

//   // Tasks
//   getTasks: (params) => client.get("/api/tasks/", { params }),
//   getTask: (id) => client.get(`/api/tasks/${id}`),
//   getSubtasks: (id) => client.get(`/api/tasks/${id}/subtasks`),
//   createTask: (data) => client.post("/api/tasks/", data),
//   updateTask: (id, data) => client.patch(`/api/tasks/${id}`, data),
//   deleteTask: (id) => client.delete(`/api/tasks/${id}`),

//   // Indents
//   getIndents: (params) => client.get("/api/indents/", { params }),
//   createIndent: (data) => client.post("/api/indents/", data),
//   updateIndent: (id, data) => client.patch(`/api/indents/${id}`, data),
//   deleteIndent: (id) => client.delete(`/api/indents/${id}`),

//   // GRN
//   getGRNs: (params) => client.get("/api/grn/", { params }),
//   createGRN: (data) => client.post("/api/grn/", data),

//   // Inventory
//   getInventory: (params) => client.get("/api/inventory/", { params }),

//   // Financials
//   getCostHeads: (params) => client.get("/api/financials/cost-heads/", { params }),
//   createCostHead: (data) => client.post("/api/financials/cost-heads/", data),
//   getInvoices: (params) => client.get("/api/financials/invoices/", { params }),
//   createInvoice: (data) => client.post("/api/financials/invoices/", data),
//   updateInvoice: (id, data) => client.patch(`/api/financials/invoices/${id}`, data),
//   getRABills: (params) => client.get("/api/financials/ra-bills/", { params }),
//   createRABill: (data) => client.post("/api/financials/ra-bills/", data),
//   updateRABill: (id, data) => client.patch(`/api/financials/ra-bills/${id}`, data),
//   getBudgetSummary: (projectId) => client.get(`/api/financials/budget-summary/${projectId}`),

//   // Equipment
//   getEquipment: (params) => client.get("/api/equipment/", { params }),
//   createEquipment: (data) => client.post("/api/equipment/", data),
//   updateEquipment: (id, data) => client.patch(`/api/equipment/${id}`, data),
//   deleteEquipment: (id) => client.delete(`/api/equipment/${id}`),
//   getEquipmentLogs: (id, params) => client.get(`/api/equipment/${id}/logs`, { params }),
//   createEquipmentLog: (id, data) => client.post(`/api/equipment/${id}/logs`, data),
//   getEquipmentSummary: (id) => client.get(`/api/equipment/${id}/summary`),

//   // Issues
//   getIssues: (params) => client.get("/api/issues/", { params }),
//   createIssue: (data) => client.post("/api/issues/", data),
//   updateIssue: (id, data) => client.patch(`/api/issues/${id}`, data),
//   deleteIssue: (id) => client.delete(`/api/issues/${id}`),

//   // Daily Logs
//   getDailyLogs: (params) => client.get("/api/daily-logs/", { params }),
//   createDailyLog: (data) => client.post("/api/daily-logs/", data),
//   updateDailyLog: (id, data) => client.patch(`/api/daily-logs/${id}`, data),

//   // Drawings
//   getDrawings: (params) => client.get("/api/drawings/", { params }),
//   createDrawing: (data) => client.post("/api/drawings/", data),
//   deleteDrawing: (id) => client.delete(`/api/drawings/${id}`),

//   // Attendance
//   getAttendance: (params) => client.get("/api/attendance/", { params }),
//   getAttendanceStatus: () => client.get("/api/attendance/status/"),
//   clockToggle: (data) => client.post("/api/attendance/clock/", data),

//   // Notifications
//   getNotifications: (params) => client.get("/api/notifications/", { params }),
//   markRead: (id) => client.patch(`/api/notifications/${id}/read`),
//   markAllRead: () => client.patch("/api/notifications/read-all"),
//   getUnreadCount: () => client.get("/api/notifications/unread-count"),
// };

// export { client, api };

import axios from "axios";

const BASE = import.meta.env.VITE_API_URL ?? "";
const client = axios.create({ baseURL: BASE });

client.interceptors.request.use((config) => {
  const token = localStorage.getItem("access_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

client.interceptors.response.use(
  (res) => res,
  async (err) => {
    const original = err.config;
    if (err.response?.status === 401 && !original._retry) {
      original._retry = true;
      try {
        const refresh = localStorage.getItem("refresh_token");
        const { data } = await axios.post(`${BASE}/api/auth/refresh`, { refresh_token: refresh });
        localStorage.setItem("access_token", data.access_token);
        localStorage.setItem("refresh_token", data.refresh_token);
        original.headers.Authorization = `Bearer ${data.access_token}`;
        return client(original);
      } catch {
        localStorage.clear();
        window.location.href = "/login";
      }
    }
    return Promise.reject(err);
  }
);

const api = {
  // Auth
  login: (email, password) => client.post("/api/auth/login", { email, password }),
  register: (data) => client.post("/api/auth/register", data),
  me: () => client.get("/api/auth/me"),
  updateMe: (data) => client.patch("/api/auth/me", data),
  logout: () => { localStorage.clear(); window.location.href = "/login"; },

  // Users
  getUsers: () => client.get("/api/users/"),
  updateUser: (id, data) => client.patch(`/api/users/${id}`, data),

  // Dashboard
  dashboard: () => client.get("/api/projects/dashboard"),

  // Projects
  getProjects: (params) => client.get("/api/projects/", { params }),
  getProject: (id) => client.get(`/api/projects/${id}`),
  createProject: (data) => client.post("/api/projects/", data),
  updateProject: (id, data) => client.patch(`/api/projects/${id}`, data),
  deleteProject: (id) => client.delete(`/api/projects/${id}`),
  assignEngineerToProject: (projectId, engId) => client.post(`/api/projects/${projectId}/engineers/${engId}`),
  unassignEngineerFromProject: (projectId, engId) => client.delete(`/api/projects/${projectId}/engineers/${engId}`),
  getProjectEngineers: (projectId) => client.get(`/api/projects/${projectId}/engineers`),

  // Tasks
  getTasks: (params) => client.get("/api/tasks/", { params }),
  getTask: (id) => client.get(`/api/tasks/${id}`),
  getSubtasks: (id) => client.get(`/api/tasks/${id}/subtasks`),
  createTask: (data) => client.post("/api/tasks/", data),
  updateTask: (id, data) => client.patch(`/api/tasks/${id}`, data),
  deleteTask: (id) => client.delete(`/api/tasks/${id}`),
  getTaskLogs: (taskId) => client.get(`/api/tasks/${taskId}/logs`),
  addTaskLog: (taskId, data) => client.post(`/api/tasks/${taskId}/logs`, data),

  // Indents
  getIndents: (params) => client.get("/api/indents/", { params }),
  createIndent: (data) => client.post("/api/indents/", data),
  updateIndent: (id, data) => client.patch(`/api/indents/${id}`, data),
  deleteIndent: (id) => client.delete(`/api/indents/${id}`),

  // GRN
  getGRNs: (params) => client.get("/api/grn/", { params }),
  createGRN: (data) => client.post("/api/grn/", data),

  // Inventory
  getInventory: (params) => client.get("/api/inventory/", { params }),

  // Financials
  getCostHeads: (params) => client.get("/api/financials/cost-heads/", { params }),
  createCostHead: (data) => client.post("/api/financials/cost-heads/", data),
  getInvoices: (params) => client.get("/api/financials/invoices/", { params }),
  createInvoice: (data) => client.post("/api/financials/invoices/", data),
  updateInvoice: (id, data) => client.patch(`/api/financials/invoices/${id}`, data),
  getRABills: (params) => client.get("/api/financials/ra-bills/", { params }),
  createRABill: (data) => client.post("/api/financials/ra-bills/", data),
  updateRABill: (id, data) => client.patch(`/api/financials/ra-bills/${id}`, data),
  getBudgetSummary: (projectId) => client.get(`/api/financials/budget-summary/${projectId}`),

  // Equipment
  getEquipment: (params) => client.get("/api/equipment/", { params }),
  createEquipment: (data) => client.post("/api/equipment/", data),
  updateEquipment: (id, data) => client.patch(`/api/equipment/${id}`, data),
  deleteEquipment: (id) => client.delete(`/api/equipment/${id}`),
  getEquipmentLogs: (id, params) => client.get(`/api/equipment/${id}/logs`, { params }),
  createEquipmentLog: (id, data) => client.post(`/api/equipment/${id}/logs`, data),
  getEquipmentSummary: (id) => client.get(`/api/equipment/${id}/summary`),

  // Issues
  getIssues: (params) => client.get("/api/issues/", { params }),
  createIssue: (data) => client.post("/api/issues/", data),
  updateIssue: (id, data) => client.patch(`/api/issues/${id}`, data),
  deleteIssue: (id) => client.delete(`/api/issues/${id}`),

  // Daily Logs
  getDailyLogs: (params) => client.get("/api/daily-logs/", { params }),
  createDailyLog: (data) => client.post("/api/daily-logs/", data),
  updateDailyLog: (id, data) => client.patch(`/api/daily-logs/${id}`, data),

  // Drawings
  getDrawings: (params) => client.get("/api/drawings/", { params }),
  createDrawing: (data) => client.post("/api/drawings/", data),
  deleteDrawing: (id) => client.delete(`/api/drawings/${id}`),

  // Attendance
  getAttendance: (params) => client.get("/api/attendance/", { params }),
  getAttendanceStatus: () => client.get("/api/attendance/status/"),
  clockToggle: (data) => client.post("/api/attendance/clock/", data),
  forceClockOut: (id) => client.patch(`/api/attendance/${id}/force-clockout/`),
  // Notifications
  getNotifications: (params) => client.get("/api/notifications/", { params }),
  markRead: (id) => client.patch(`/api/notifications/${id}/read`),
  markAllRead: () => client.patch("/api/notifications/read-all"),
  getUnreadCount: () => client.get("/api/notifications/unread-count"),
};

export { client, api };