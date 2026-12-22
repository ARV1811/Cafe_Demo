"use client";

import React, { useEffect, useState } from "react";
import { Check, Plus, ShieldCheck, UserCog } from "lucide-react";
import {
  PermissionKey,
  RolePermissionMatrix,
  StaffMember,
  StaffRole,
} from "@/types";
import { staffService } from "@/services";
import { ROLE_CONFIG, useAdminRoleStore } from "@/store/useAdminRoleStore";
import { useUIStore } from "@/store";
import { Badge, Button } from "@/components/ui";
import { SEED_ROLE_PERMISSIONS } from "@/data";

const ROLES: StaffRole[] = ["owner", "manager", "chef", "waiter", "cashier"];

const ALL_PERMISSIONS: Array<{ key: PermissionKey; label: string }> = [
  { key: "view_revenue", label: "View Revenue & Sales Charts" },
  { key: "manage_menu", label: "Manage Menu & Availability" },
  { key: "manage_categories", label: "Manage Categories" },
  { key: "manage_orders", label: "Process Live Orders" },
  { key: "manage_kitchen", label: "Use Kitchen Kanban Board" },
  { key: "assign_chefs", label: "Assign & Reassign Chefs" },
  { key: "override_priority", label: "Override Order Priority" },
  { key: "cancel_orders", label: "Cancel Orders" },
  { key: "manage_tables", label: "Manage Tables & QR Codes" },
  { key: "manage_reservations", label: "Manage Table Reservations" },
  { key: "manage_inventory", label: "Inventory, Suppliers & POs" },
  { key: "manage_service", label: "Waiter Floor & Guest Calls" },
  { key: "manage_billing", label: "Cashier Billing & Receipts" },
  { key: "apply_discounts", label: "Apply Authorized Discounts" },
  { key: "manage_expenses", label: "Manage Expenses & P&L" },
  { key: "manage_invoices", label: "Generate GST Invoices" },
  { key: "manage_offers", label: "Manage Offers & Coupons" },
  { key: "manage_homepage", label: "Edit Homepage Studio" },
  { key: "manage_customers", label: "View Customer Directory" },
  { key: "manage_loyalty", label: "Manage Loyalty & Rewards" },
  { key: "manage_reviews", label: "Moderate & Reply to Reviews" },
  { key: "manage_tasks", label: "Manage Internal Staff Tasks" },
  { key: "manage_attendance", label: "Track Staff Attendance" },
  { key: "manage_staff", label: "Manage Staff & Permissions" },
  { key: "manage_settings", label: "Manage Cafe Settings" },
];

export default function AdminStaffPage() {
  const pushToast = useUIStore((s) => s.pushToast);
  const currentRole = useAdminRoleStore((s) => s.currentRole);
  const setRole = useAdminRoleStore((s) => s.setRole);

  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [permissions, setPermissions] = useState<RolePermissionMatrix>(
    SEED_ROLE_PERMISSIONS
  );
  const [selectedPermRole, setSelectedPermRole] = useState<StaffRole>("manager");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setNewRole] = useState<StaffRole>("chef");
  const [shift, setShift] = useState("Morning 8 AM – 4 PM");

  useEffect(() => {
    Promise.all([
      staffService.getStaff(),
      staffService.getPermissions(),
    ]).then(([sRes, pRes]) => {
      setStaff(sRes.data);
      setPermissions(pRes.data);
    });
  }, []);

  const handleRoleUpdate = async (id: string, nextRole: StaffRole) => {
    const res = await staffService.updateStaffMember(id, { role: nextRole });
    setStaff(res.data);
    pushToast({ title: "Staff role updated", tone: "success" });
  };

  const handleAddStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) {
      pushToast({ title: "Enter staff name and email", tone: "warning" });
      return;
    }
    const res = await staffService.createStaffMember({
      name: name.trim(),
      email: email.trim(),
      role,
      shift,
    });
    setStaff(res.data);
    setName("");
    setEmail("");
    pushToast({ title: "Team member added", tone: "success" });
  };

  const togglePermission = async (perm: PermissionKey) => {
    if (selectedPermRole === "owner") return; // Owner always retains full access
    const currentList = permissions[selectedPermRole] ?? [];
    const nextList = currentList.includes(perm)
      ? currentList.filter((p) => p !== perm)
      : [...currentList, perm];

    const res = await staffService.updatePermissions(selectedPermRole, nextList);
    setPermissions(res.data);
    pushToast({
      title: `Updated ${selectedPermRole.toUpperCase()} permissions`,
      tone: "success",
    });
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-3xl font-bold text-[#362019]">
          Staff &amp;{" "}
          <span className="font-script font-normal text-[#7C1835]">
            Role Permissions
          </span>
        </h1>
        <p className="mt-1 text-sm text-[#6E5248]">
          Manage team members, preview role dashboards, and configure role permission placeholders.
        </p>
      </div>

      {/* Role Preview Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {ROLES.map((r) => {
          const meta = ROLE_CONFIG[r];
          const active = currentRole === r;
          return (
            <button
              key={r}
              type="button"
              onClick={() => setRole(r)}
              className={`rounded-3xl border p-5 text-left transition-all cursor-pointer ${
                active
                  ? "border-[#7C1835] bg-[#7C1835] text-[#FFFBF7] shadow-burgundy"
                  : "border-[#362019]/10 bg-[#FFFBF7] text-[#362019] hover:border-[#7C1835]/40"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-display text-lg font-bold">
                  {meta.label}
                </span>
                <ShieldCheck
                  className={`h-4 w-4 ${
                    active ? "text-[#F6D398]" : "text-[#7C1835]"
                  }`}
                />
              </div>
              <p
                className={`mt-1.5 text-xs ${
                  active ? "text-[#FFF0E5]/85" : "text-[#6E5248]"
                }`}
              >
                {meta.subtitle}
              </p>
              <p
                className={`mt-2.5 text-[10px] font-semibold uppercase tracking-wider ${
                  active ? "text-[#F6D398]" : "text-[#7C1835]"
                }`}
              >
                {active ? "Active Preview" : "Click to Preview Role"}
              </p>
            </button>
          );
        })}
      </div>

      {/* Staff List + Add Form */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-7">
          {staff.map((member) => (
            <div
              key={member.id}
              className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-[#362019]/10 bg-[#FFFBF7] p-4 shadow-card"
            >
              <div className="flex items-center gap-3.5">
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#7C1835] font-display text-sm font-bold text-[#FFFBF7]">
                  {member.avatarInitials}
                </span>
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-bold text-[#362019]">{member.name}</p>
                    <Badge variant="cream">{member.role}</Badge>
                  </div>
                  <p className="text-xs text-[#6E5248]">
                    {member.email} • {member.shift}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <UserCog className="h-4 w-4 text-[#7C1835]" />
                <select
                  value={member.role}
                  onChange={(e) =>
                    handleRoleUpdate(member.id, e.target.value as StaffRole)
                  }
                  aria-label={`Change role for ${member.name}`}
                  className="rounded-full border border-[#362019]/15 bg-[#FFF0E5] px-3 py-1.5 text-xs font-semibold text-[#362019]"
                >
                  <option value="owner">Owner</option>
                  <option value="manager">Manager</option>
                  <option value="chef">Chef</option>
                  <option value="waiter">Waiter</option>
                  <option value="cashier">Cashier</option>
                </select>
              </div>
            </div>
          ))}
        </div>

        <form
          onSubmit={handleAddStaff}
          className="rounded-3xl border border-[#362019]/10 bg-[#FFFBF7] p-6 shadow-editorial space-y-4 lg:col-span-5"
        >
          <h2 className="font-display text-xl font-bold text-[#362019]">
            Add Team Member
          </h2>
          <div>
            <label className="text-xs font-semibold">Full Name *</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Ava Chen"
              className="mt-1 w-full rounded-2xl border border-[#362019]/15 bg-white px-3.5 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold">Email *</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="ava@brewandbite.cafe"
              className="mt-1 w-full rounded-2xl border border-[#362019]/15 bg-white px-3.5 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold">Role</label>
              <select
                value={role}
                onChange={(e) => setNewRole(e.target.value as StaffRole)}
                className="mt-1 w-full rounded-2xl border border-[#362019]/15 bg-white px-3 py-2 text-sm"
              >
                <option value="chef">Chef (Kitchen)</option>
                <option value="waiter">Waiter (Service)</option>
                <option value="cashier">Cashier (Billing)</option>
                <option value="manager">Manager</option>
                <option value="owner">Owner</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold">Shift</label>
              <input
                type="text"
                value={shift}
                onChange={(e) => setShift(e.target.value)}
                className="mt-1 w-full rounded-2xl border border-[#362019]/15 bg-white px-3 py-2 text-xs"
              />
            </div>
          </div>

          <Button type="submit" variant="primary" size="md" className="w-full">
            <Plus className="h-4 w-4" />
            Add Team Member
          </Button>
        </form>
      </div>

      {/* Role & Permission Matrix */}
      <section className="rounded-3xl border border-[#362019]/10 bg-[#FFFBF7] p-6 shadow-card space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-bold text-[#362019]">
              Role Permission Matrix
            </h2>
            <p className="text-xs text-[#6E5248]">
              Select a role to inspect or toggle its operational capabilities (enforced server-side when connected).
            </p>
          </div>
          <div className="flex gap-2">
            {ROLES.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setSelectedPermRole(r)}
                className={`rounded-full px-4 py-1.5 text-xs font-semibold capitalize cursor-pointer ${
                  selectedPermRole === r
                    ? "bg-[#7C1835] text-white"
                    : "border border-[#362019]/15 bg-[#FFF0E5]/60 text-[#362019]"
                }`}
              >
                {r}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {ALL_PERMISSIONS.map((perm) => {
            const enabled = (permissions[selectedPermRole] ?? []).includes(
              perm.key
            );
            return (
              <button
                key={perm.key}
                type="button"
                disabled={selectedPermRole === "owner"}
                onClick={() => togglePermission(perm.key)}
                className={`flex items-center gap-2.5 rounded-2xl border p-3 text-left text-xs transition-all cursor-pointer ${
                  enabled
                    ? "border-[#7C1835]/30 bg-[#FFF0E5] text-[#362019] font-semibold"
                    : "border-[#362019]/10 bg-white text-[#6E5248]"
                } disabled:cursor-default`}
              >
                <span
                  className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                    enabled
                      ? "border-[#7C1835] bg-[#7C1835] text-white"
                      : "border-[#362019]/25"
                  }`}
                >
                  {enabled && <Check className="h-3 w-3" />}
                </span>
                <span>{perm.label}</span>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
