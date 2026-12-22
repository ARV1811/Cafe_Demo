"use client";

import React from "react";
import { useAdminRoleStore } from "@/store/useAdminRoleStore";
import { OwnerDashboard } from "@/components/admin/dashboards/OwnerDashboard";
import { ManagerDashboard } from "@/components/admin/dashboards/ManagerDashboard";
import { ChefKitchenDashboard } from "@/components/admin/dashboards/ChefKitchenDashboard";
import { WaiterDashboard } from "@/components/admin/dashboards/WaiterDashboard";
import { CashierDashboard } from "@/components/admin/dashboards/CashierDashboard";

export default function AdminDashboardPage() {
  const currentRole = useAdminRoleStore((s) => s.currentRole);

  if (currentRole === "chef") {
    return <ChefKitchenDashboard />;
  }

  if (currentRole === "waiter") {
    return <WaiterDashboard />;
  }

  if (currentRole === "cashier") {
    return <CashierDashboard />;
  }

  if (currentRole === "manager") {
    return <ManagerDashboard />;
  }

  return <OwnerDashboard />;
}
