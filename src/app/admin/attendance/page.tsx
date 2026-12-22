"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Award, CheckCircle2, ClipboardCheck, Clock } from "lucide-react";
import {
  AttendanceRecord,
  AttendanceStatus,
  Order,
  StaffTask,
} from "@/types";
import { attendanceService, orderService, taskService } from "@/services";
import { cafeRepository } from "@/repositories/cafeRepository";
import { useUIStore } from "@/store";
import { Badge } from "@/components/ui";
import { cn } from "@/lib/utils";

export default function AdminAttendancePage() {
  const pushToast = useUIStore((s) => s.pushToast);

  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [tasks, setTasks] = useState<StaffTask[]>([]);

  const loadData = useCallback(async () => {
    const [aRes, oRes, tRes] = await Promise.all([
      attendanceService.getAttendance(),
      orderService.getOrders(),
      taskService.getTasks(),
    ]);
    setRecords(aRes.data);
    setOrders(oRes.data);
    setTasks(tRes.data);
  }, []);

  useEffect(() => {
    loadData();
    return cafeRepository.subscribe(loadData);
  }, [loadData]);

  const handleStatusChange = async (
    rec: AttendanceRecord,
    status: AttendanceStatus
  ) => {
    await attendanceService.updateAttendanceStatus(rec.id, status);
    pushToast({
      title: `${rec.staffName} → ${status.replace("_", " ")}`,
      tone: "success",
    });
  };

  const presentCount = records.filter((r) => r.status === "present").length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-[#362019]">
            Shift &amp;{" "}
            <span className="font-script font-normal text-[#7C1835]">
              Attendance
            </span>
          </h1>
          <p className="mt-1 text-sm text-[#6E5248]">
            Track daily check-ins, shift breaks, and staff performance across floor and kitchen teams.
          </p>
        </div>

        <div className="inline-flex items-center gap-2 rounded-full bg-[#FFFBF7] border border-[#362019]/12 px-4 py-2 text-xs font-bold text-[#7C1835]">
          <CheckCircle2 className="h-4 w-4 text-emerald-700" />
          {presentCount} / {records.length} Active on Floor
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {records.map((rec) => {
          const handledOrders = orders.filter(
            (o) =>
              o.assignedChefName === rec.staffName ||
              o.assignedWaiterName === rec.staffName
          ).length;
          const completedTasks = tasks.filter(
            (t) =>
              t.assigneeName === rec.staffName && t.status === "completed"
          ).length;

          return (
            <div
              key={rec.id}
              className="rounded-3xl border border-[#362019]/10 bg-[#FFFBF7] p-5 shadow-card space-y-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-display text-xl font-bold text-[#362019]">
                      {rec.staffName}
                    </span>
                    <Badge variant="cream">{rec.role}</Badge>
                  </div>
                  <p className="text-xs text-[#6E5248] mt-0.5">{rec.shift}</p>
                </div>

                <select
                  value={rec.status}
                  onChange={(e) =>
                    handleStatusChange(rec, e.target.value as AttendanceStatus)
                  }
                  aria-label={`Attendance status for ${rec.staffName}`}
                  className={cn(
                    "rounded-full border px-3 py-1 text-xs font-semibold cursor-pointer",
                    rec.status === "present"
                      ? "border-emerald-700/25 bg-emerald-50 text-emerald-900"
                      : rec.status === "on_break"
                        ? "border-[#F6A078] bg-[#FFF0E5] text-[#7C1835]"
                        : "border-[#362019]/15 bg-white text-[#6E5248]"
                  )}
                >
                  <option value="present">Present</option>
                  <option value="on_break">On Break</option>
                  <option value="checked_out">Checked Out</option>
                  <option value="absent">Absent</option>
                </select>
              </div>

              <div className="grid grid-cols-3 gap-2 rounded-2xl bg-[#FFF0E5]/55 p-3 text-xs">
                <div>
                  <p className="flex items-center gap-1 text-[10px] text-[#6E5248]">
                    <Clock className="h-3 w-3 text-[#7C1835]" />
                    Check-In
                  </p>
                  <p className="font-bold text-[#362019]">
                    {rec.checkInTime || "—"}
                  </p>
                </div>
                <div>
                  <p className="flex items-center gap-1 text-[10px] text-[#6E5248]">
                    <ClipboardCheck className="h-3 w-3 text-[#7C1835]" />
                    Orders Handled
                  </p>
                  <p className="font-bold text-[#362019]">{handledOrders}</p>
                </div>
                <div>
                  <p className="flex items-center gap-1 text-[10px] text-[#6E5248]">
                    <Award className="h-3 w-3 text-[#7C1835]" />
                    Tasks Done
                  </p>
                  <p className="font-bold text-[#362019]">{completedTasks}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
