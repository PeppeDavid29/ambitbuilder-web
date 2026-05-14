import { describe, it, expect, vi, beforeEach } from "vitest";

// Mock axios before importing client
vi.mock("axios", () => {
  const mockInstance = {
    interceptors: {
      request: { use: vi.fn() },
      response: { use: vi.fn() },
    },
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  };
  const axios = {
    create: vi.fn(() => mockInstance),
    post: vi.fn(),
    default: { create: vi.fn(() => mockInstance) },
  };
  axios.default = axios;
  return { default: axios, ...axios };
});

// Mock import.meta.env
vi.stubGlobal("import", { meta: { env: { VITE_API_URL: "http://localhost:8000" } } });

describe("API client module", () => {
  it("creates an axios instance with the correct base URL", async () => {
    const axios = (await import("axios")).default;
    await import("../api/client.js");
    expect(axios.create).toHaveBeenCalledWith(
      expect.objectContaining({ baseURL: expect.any(String) })
    );
  });

  it("exports client and api objects", async () => {
    const mod = await import("../api/client.js");
    expect(mod.client).toBeDefined();
    expect(mod.api).toBeDefined();
  });
});

describe("api object methods", () => {
  let api, client;

  beforeEach(async () => {
    vi.resetModules();
    const mod = await import("../api/client.js");
    api = mod.api;
    client = mod.client;
  });

  // Auth
  it("api.login calls POST /api/auth/login", () => {
    api.login("user@test.com", "pass");
    expect(client.post).toHaveBeenCalledWith("/api/auth/login", {
      email: "user@test.com",
      password: "pass",
    });
  });

  it("api.register calls POST /api/auth/register", () => {
    const data = { name: "Alice", email: "alice@test.com", password: "pass", role: "engineer" };
    api.register(data);
    expect(client.post).toHaveBeenCalledWith("/api/auth/register", data);
  });

  it("api.me calls GET /api/auth/me", () => {
    api.me();
    expect(client.get).toHaveBeenCalledWith("/api/auth/me");
  });

  it("api.updateMe calls PATCH /api/auth/me", () => {
    api.updateMe({ phone: "1234567890" });
    expect(client.patch).toHaveBeenCalledWith("/api/auth/me", { phone: "1234567890" });
  });

  // Users
  it("api.getUsers calls GET /api/users/", () => {
    api.getUsers();
    expect(client.get).toHaveBeenCalledWith("/api/users/");
  });

  it("api.updateUser calls PATCH /api/users/:id", () => {
    api.updateUser(5, { role: "manager" });
    expect(client.patch).toHaveBeenCalledWith("/api/users/5", { role: "manager" });
  });

  // Dashboard
  it("api.dashboard calls GET /api/projects/dashboard", () => {
    api.dashboard();
    expect(client.get).toHaveBeenCalledWith("/api/projects/dashboard");
  });

  // Projects
  it("api.getProjects calls GET /api/projects/ with params", () => {
    api.getProjects({ status: "active" });
    expect(client.get).toHaveBeenCalledWith("/api/projects/", { params: { status: "active" } });
  });

  it("api.getProject calls GET /api/projects/:id", () => {
    api.getProject(7);
    expect(client.get).toHaveBeenCalledWith("/api/projects/7");
  });

  it("api.createProject calls POST /api/projects/", () => {
    const data = { name: "Tower A" };
    api.createProject(data);
    expect(client.post).toHaveBeenCalledWith("/api/projects/", data);
  });

  it("api.updateProject calls PATCH /api/projects/:id", () => {
    api.updateProject(7, { status: "on_hold" });
    expect(client.patch).toHaveBeenCalledWith("/api/projects/7", { status: "on_hold" });
  });

  it("api.deleteProject calls DELETE /api/projects/:id", () => {
    api.deleteProject(7);
    expect(client.delete).toHaveBeenCalledWith("/api/projects/7");
  });

  it("api.assignEngineerToProject calls POST /api/projects/:pid/engineers/:eid", () => {
    api.assignEngineerToProject(2, 5);
    expect(client.post).toHaveBeenCalledWith("/api/projects/2/engineers/5");
  });

  it("api.unassignEngineerFromProject calls DELETE /api/projects/:pid/engineers/:eid", () => {
    api.unassignEngineerFromProject(2, 5);
    expect(client.delete).toHaveBeenCalledWith("/api/projects/2/engineers/5");
  });

  it("api.getProjectEngineers calls GET /api/projects/:pid/engineers", () => {
    api.getProjectEngineers(3);
    expect(client.get).toHaveBeenCalledWith("/api/projects/3/engineers");
  });

  // Tasks
  it("api.getTasks calls GET /api/tasks/ with params", () => {
    api.getTasks({ project_id: 1 });
    expect(client.get).toHaveBeenCalledWith("/api/tasks/", { params: { project_id: 1 } });
  });

  it("api.getTask calls GET /api/tasks/:id", () => {
    api.getTask(10);
    expect(client.get).toHaveBeenCalledWith("/api/tasks/10");
  });

  it("api.getSubtasks calls GET /api/tasks/:id/subtasks", () => {
    api.getSubtasks(10);
    expect(client.get).toHaveBeenCalledWith("/api/tasks/10/subtasks");
  });

  it("api.createTask calls POST /api/tasks/", () => {
    const data = { project_id: 1, title: "Dig" };
    api.createTask(data);
    expect(client.post).toHaveBeenCalledWith("/api/tasks/", data);
  });

  it("api.updateTask calls PATCH /api/tasks/:id", () => {
    api.updateTask(10, { status: "completed" });
    expect(client.patch).toHaveBeenCalledWith("/api/tasks/10", { status: "completed" });
  });

  it("api.deleteTask calls DELETE /api/tasks/:id", () => {
    api.deleteTask(10);
    expect(client.delete).toHaveBeenCalledWith("/api/tasks/10");
  });

  it("api.getTaskLogs calls GET /api/tasks/:id/logs", () => {
    api.getTaskLogs(10);
    expect(client.get).toHaveBeenCalledWith("/api/tasks/10/logs");
  });

  it("api.addTaskLog calls POST /api/tasks/:id/logs", () => {
    api.addTaskLog(10, { description: "done" });
    expect(client.post).toHaveBeenCalledWith("/api/tasks/10/logs", { description: "done" });
  });

  // Indents
  it("api.getIndents calls GET /api/indents/", () => {
    api.getIndents({});
    expect(client.get).toHaveBeenCalledWith("/api/indents/", { params: {} });
  });

  it("api.createIndent calls POST /api/indents/", () => {
    const data = { project_id: 1, material_name: "Cement" };
    api.createIndent(data);
    expect(client.post).toHaveBeenCalledWith("/api/indents/", data);
  });

  it("api.updateIndent calls PATCH /api/indents/:id", () => {
    api.updateIndent(3, { status: "approved" });
    expect(client.patch).toHaveBeenCalledWith("/api/indents/3", { status: "approved" });
  });

  it("api.deleteIndent calls DELETE /api/indents/:id", () => {
    api.deleteIndent(3);
    expect(client.delete).toHaveBeenCalledWith("/api/indents/3");
  });

  // GRN
  it("api.getGRNs calls GET /api/grn/", () => {
    api.getGRNs({});
    expect(client.get).toHaveBeenCalledWith("/api/grn/", { params: {} });
  });

  it("api.createGRN calls POST /api/grn/", () => {
    const data = { indent_id: 1 };
    api.createGRN(data);
    expect(client.post).toHaveBeenCalledWith("/api/grn/", data);
  });

  // Inventory
  it("api.getInventory calls GET /api/inventory/", () => {
    api.getInventory({ project_id: 1 });
    expect(client.get).toHaveBeenCalledWith("/api/inventory/", { params: { project_id: 1 } });
  });

  // Financials
  it("api.getCostHeads calls GET /api/financials/cost-heads/", () => {
    api.getCostHeads({ project_id: 1 });
    expect(client.get).toHaveBeenCalledWith("/api/financials/cost-heads/", { params: { project_id: 1 } });
  });

  it("api.createCostHead calls POST /api/financials/cost-heads/", () => {
    api.createCostHead({ project_id: 1, name: "Labour" });
    expect(client.post).toHaveBeenCalledWith("/api/financials/cost-heads/", { project_id: 1, name: "Labour" });
  });

  it("api.getInvoices calls GET /api/financials/invoices/", () => {
    api.getInvoices({});
    expect(client.get).toHaveBeenCalledWith("/api/financials/invoices/", { params: {} });
  });

  it("api.createInvoice calls POST /api/financials/invoices/", () => {
    api.createInvoice({ vendor: "X" });
    expect(client.post).toHaveBeenCalledWith("/api/financials/invoices/", { vendor: "X" });
  });

  it("api.updateInvoice calls PATCH /api/financials/invoices/:id", () => {
    api.updateInvoice(4, { status: "paid" });
    expect(client.patch).toHaveBeenCalledWith("/api/financials/invoices/4", { status: "paid" });
  });

  it("api.getRABills calls GET /api/financials/ra-bills/", () => {
    api.getRABills({});
    expect(client.get).toHaveBeenCalledWith("/api/financials/ra-bills/", { params: {} });
  });

  it("api.createRABill calls POST /api/financials/ra-bills/", () => {
    api.createRABill({ bill_number: "RA-01" });
    expect(client.post).toHaveBeenCalledWith("/api/financials/ra-bills/", { bill_number: "RA-01" });
  });

  it("api.updateRABill calls PATCH /api/financials/ra-bills/:id", () => {
    api.updateRABill(2, { status: "approved" });
    expect(client.patch).toHaveBeenCalledWith("/api/financials/ra-bills/2", { status: "approved" });
  });

  it("api.getBudgetSummary calls GET /api/financials/budget-summary/:id", () => {
    api.getBudgetSummary(1);
    expect(client.get).toHaveBeenCalledWith("/api/financials/budget-summary/1");
  });

  // Equipment
  it("api.getEquipment calls GET /api/equipment/", () => {
    api.getEquipment({});
    expect(client.get).toHaveBeenCalledWith("/api/equipment/", { params: {} });
  });

  it("api.createEquipment calls POST /api/equipment/", () => {
    api.createEquipment({ name: "Crane" });
    expect(client.post).toHaveBeenCalledWith("/api/equipment/", { name: "Crane" });
  });

  it("api.updateEquipment calls PATCH /api/equipment/:id", () => {
    api.updateEquipment(6, { status: "in_use" });
    expect(client.patch).toHaveBeenCalledWith("/api/equipment/6", { status: "in_use" });
  });

  it("api.deleteEquipment calls DELETE /api/equipment/:id", () => {
    api.deleteEquipment(6);
    expect(client.delete).toHaveBeenCalledWith("/api/equipment/6");
  });

  it("api.getEquipmentLogs calls GET /api/equipment/:id/logs", () => {
    api.getEquipmentLogs(6, {});
    expect(client.get).toHaveBeenCalledWith("/api/equipment/6/logs", { params: {} });
  });

  it("api.createEquipmentLog calls POST /api/equipment/:id/logs", () => {
    api.createEquipmentLog(6, { hours_used: 8 });
    expect(client.post).toHaveBeenCalledWith("/api/equipment/6/logs", { hours_used: 8 });
  });

  it("api.getEquipmentSummary calls GET /api/equipment/:id/summary", () => {
    api.getEquipmentSummary(6);
    expect(client.get).toHaveBeenCalledWith("/api/equipment/6/summary");
  });

  // Issues
  it("api.getIssues calls GET /api/issues/", () => {
    api.getIssues({});
    expect(client.get).toHaveBeenCalledWith("/api/issues/", { params: {} });
  });

  it("api.createIssue calls POST /api/issues/", () => {
    api.createIssue({ title: "Crack" });
    expect(client.post).toHaveBeenCalledWith("/api/issues/", { title: "Crack" });
  });

  it("api.updateIssue calls PATCH /api/issues/:id", () => {
    api.updateIssue(8, { status: "resolved" });
    expect(client.patch).toHaveBeenCalledWith("/api/issues/8", { status: "resolved" });
  });

  it("api.deleteIssue calls DELETE /api/issues/:id", () => {
    api.deleteIssue(8);
    expect(client.delete).toHaveBeenCalledWith("/api/issues/8");
  });

  // Daily Logs
  it("api.getDailyLogs calls GET /api/daily-logs/", () => {
    api.getDailyLogs({});
    expect(client.get).toHaveBeenCalledWith("/api/daily-logs/", { params: {} });
  });

  it("api.createDailyLog calls POST /api/daily-logs/", () => {
    api.createDailyLog({ work_done: "Poured slab" });
    expect(client.post).toHaveBeenCalledWith("/api/daily-logs/", { work_done: "Poured slab" });
  });

  it("api.updateDailyLog calls PATCH /api/daily-logs/:id", () => {
    api.updateDailyLog(9, { weather: "Rainy" });
    expect(client.patch).toHaveBeenCalledWith("/api/daily-logs/9", { weather: "Rainy" });
  });

  // Drawings
  it("api.getDrawings calls GET /api/drawings/", () => {
    api.getDrawings({});
    expect(client.get).toHaveBeenCalledWith("/api/drawings/", { params: {} });
  });

  it("api.createDrawing calls POST /api/drawings/", () => {
    api.createDrawing({ title: "Floor Plan" });
    expect(client.post).toHaveBeenCalledWith("/api/drawings/", { title: "Floor Plan" });
  });

  it("api.deleteDrawing calls DELETE /api/drawings/:id", () => {
    api.deleteDrawing(11);
    expect(client.delete).toHaveBeenCalledWith("/api/drawings/11");
  });

  // Attendance
  it("api.getAttendance calls GET /api/attendance/", () => {
    api.getAttendance({});
    expect(client.get).toHaveBeenCalledWith("/api/attendance/", { params: {} });
  });

  it("api.getAttendanceStatus calls GET /api/attendance/status/", () => {
    api.getAttendanceStatus();
    expect(client.get).toHaveBeenCalledWith("/api/attendance/status/");
  });

  it("api.clockToggle calls POST /api/attendance/clock/", () => {
    api.clockToggle({ lat: 12.9, lng: 77.5 });
    expect(client.post).toHaveBeenCalledWith("/api/attendance/clock/", { lat: 12.9, lng: 77.5 });
  });

  it("api.forceClockOut calls PATCH /api/attendance/:id/force-clockout/", () => {
    api.forceClockOut(42);
    expect(client.patch).toHaveBeenCalledWith("/api/attendance/42/force-clockout/");
  });

  // Notifications
  it("api.getNotifications calls GET /api/notifications/", () => {
    api.getNotifications({});
    expect(client.get).toHaveBeenCalledWith("/api/notifications/", { params: {} });
  });

  it("api.markRead calls PATCH /api/notifications/:id/read", () => {
    api.markRead(15);
    expect(client.patch).toHaveBeenCalledWith("/api/notifications/15/read");
  });

  it("api.markAllRead calls PATCH /api/notifications/read-all", () => {
    api.markAllRead();
    expect(client.patch).toHaveBeenCalledWith("/api/notifications/read-all");
  });

  it("api.getUnreadCount calls GET /api/notifications/unread-count", () => {
    api.getUnreadCount();
    expect(client.get).toHaveBeenCalledWith("/api/notifications/unread-count");
  });
});
