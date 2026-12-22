import { cafeRepository } from "@/repositories/cafeRepository";
import { ServiceError } from "@/services/api/apiClient";
import { ApiResponse, Table } from "@/types";
import { simulateNetworkDelay } from "./mockDelay";

export async function mockGetTableDetails(
  tableNumber: string
): Promise<ApiResponse<Table>> {
  await simulateNetworkDelay(120);

  const normalized = tableNumber.trim().toUpperCase();
  const snapshot = cafeRepository.getSnapshot();
  const known = snapshot.tables.find(
    (t) => t.tableNumber.toUpperCase() === normalized
  );

  if (known) {
    return {
      success: true,
      data: known,
      meta: { timestamp: new Date().toISOString() },
    };
  }

  const fallbackTable: Table = {
    id: `custom-${normalized.toLowerCase()}`,
    tableNumber: normalized,
    seats: 4,
    zone: "Indoor Lounge",
    status: "available",
    isActive: true,
    qrPath: `/menu?table=${encodeURIComponent(normalized)}`,
  };

  return {
    success: true,
    data: fallbackTable,
    meta: { timestamp: new Date().toISOString() },
  };
}

export async function mockGetAllTables(): Promise<ApiResponse<Table[]>> {
  await simulateNetworkDelay(120);
  const snapshot = cafeRepository.getSnapshot();
  return {
    success: true,
    data: snapshot.tables,
    meta: { timestamp: new Date().toISOString(), total: snapshot.tables.length },
  };
}

export async function mockCreateTable(
  data: Omit<Table, "id" | "qrPath">
): Promise<ApiResponse<Table>> {
  await simulateNetworkDelay(180);

  const normalizedNumber = data.tableNumber.trim().toUpperCase();
  const snapshot = cafeRepository.getSnapshot();
  if (
    snapshot.tables.some(
      (t) => t.tableNumber.toUpperCase() === normalizedNumber
    )
  ) {
    throw new ServiceError({
      code: "TABLE_EXISTS",
      message: `Table ${normalizedNumber} already exists.`,
      statusCode: 409,
    });
  }

  const newTable: Table = {
    ...data,
    id: `t_${Date.now().toString(36)}`,
    tableNumber: normalizedNumber,
    status: data.status ?? "available",
    qrPath: `/menu?table=${encodeURIComponent(normalizedNumber)}`,
  };

  cafeRepository.updateSnapshot((prev) => ({
    ...prev,
    tables: [...prev.tables, newTable],
  }));

  return {
    success: true,
    data: newTable,
    message: `Table ${normalizedNumber} added.`,
    meta: { timestamp: new Date().toISOString() },
  };
}

export async function mockUpdateTable(
  id: string,
  data: Partial<Table>
): Promise<ApiResponse<Table>> {
  await simulateNetworkDelay(160);

  let updated: Table | null = null;
  cafeRepository.updateSnapshot((prev) => ({
    ...prev,
    tables: prev.tables.map((t) => {
      if (t.id !== id) return t;
      const nextNum = data.tableNumber
        ? data.tableNumber.trim().toUpperCase()
        : t.tableNumber;
      updated = {
        ...t,
        ...data,
        tableNumber: nextNum,
        qrPath: `/menu?table=${encodeURIComponent(nextNum)}`,
      };
      return updated;
    }),
  }));

  if (!updated) {
    throw new ServiceError({
      code: "TABLE_NOT_FOUND",
      message: "Table not found.",
      statusCode: 404,
    });
  }

  return {
    success: true,
    data: updated,
    message: "Table updated.",
    meta: { timestamp: new Date().toISOString() },
  };
}

export async function mockDeleteTable(
  id: string
): Promise<ApiResponse<{ deletedId: string }>> {
  await simulateNetworkDelay(150);

  cafeRepository.updateSnapshot((prev) => ({
    ...prev,
    tables: prev.tables.filter((t) => t.id !== id),
  }));

  return {
    success: true,
    data: { deletedId: id },
    message: "Table removed.",
    meta: { timestamp: new Date().toISOString() },
  };
}
