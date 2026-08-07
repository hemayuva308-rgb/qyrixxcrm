import { describe, it, expect } from "vitest";
import { leadCreateSchema, followUpCreateSchema } from "@/lib/validation";
import { can, canAccessRoute } from "@/lib/rbac";

describe("leadCreateSchema", () => {
  it("rejects a lead with no name", () => {
    const result = leadCreateSchema.safeParse({
      leadName: "",
      phone: "9840012345",
      serviceIds: ["svc1"],
      priority: "WARM",
    });
    expect(result.success).toBe(false);
  });

  it("rejects a lead with no services selected", () => {
    const result = leadCreateSchema.safeParse({
      leadName: "Test Lead",
      phone: "9840012345",
      serviceIds: [],
      priority: "WARM",
    });
    expect(result.success).toBe(false);
  });

  it("accepts a minimal valid lead", () => {
    const result = leadCreateSchema.safeParse({
      leadName: "Test Lead",
      phone: "9840012345",
      serviceIds: ["svc1"],
      priority: "WARM",
    });
    expect(result.success).toBe(true);
  });
});

describe("followUpCreateSchema", () => {
  it("requires a date and method", () => {
    const result = followUpCreateSchema.safeParse({ leadId: "lead1", date: "", method: "CALL" });
    expect(result.success).toBe(false);
  });
});

describe("RBAC permissions", () => {
  it("allows Lead Generators to create and view their own leads", () => {
    expect(can("LEAD_GENERATOR", "LEAD_CREATE")).toBe(true);
    expect(can("LEAD_GENERATOR", "LEAD_VIEW_OWN")).toBe(true);
  });

  it("blocks Lead Generators from admin-only actions", () => {
    expect(can("LEAD_GENERATOR", "LEAD_VIEW_ALL")).toBe(false);
    expect(can("LEAD_GENERATOR", "USER_MANAGE")).toBe(false);
    expect(can("LEAD_GENERATOR", "AUDIT_LOG_VIEW")).toBe(false);
    expect(can("LEAD_GENERATOR", "SETTINGS_MANAGE")).toBe(false);
  });

  it("allows Sales Managers to decide on handovers but not manage users", () => {
    expect(can("SALES_MANAGER", "HANDOVER_DECIDE")).toBe(true);
    expect(can("SALES_MANAGER", "USER_MANAGE")).toBe(false);
  });

  it("gives Super Admin the settings permission that Admin lacks", () => {
    expect(can("SUPER_ADMIN", "SETTINGS_MANAGE")).toBe(true);
    expect(can("ADMIN", "SETTINGS_MANAGE")).toBe(false);
  });

  it("blocks Lead Generators from restricted routes", () => {
    expect(canAccessRoute("LEAD_GENERATOR", "/admin/users")).toBe(false);
    expect(canAccessRoute("LEAD_GENERATOR", "/sales/pipeline")).toBe(false);
    expect(canAccessRoute("LEAD_GENERATOR", "/leads")).toBe(true);
  });

  it("allows Sales Manager into /sales but not /admin", () => {
    expect(canAccessRoute("SALES_MANAGER", "/sales/pipeline")).toBe(true);
    expect(canAccessRoute("SALES_MANAGER", "/admin/users")).toBe(false);
  });
});
