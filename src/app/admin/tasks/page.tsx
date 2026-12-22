"use client";

import React, { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowRight,
  Calendar,
  MessageSquare,
  Plus,
  Trash2,
  User,
} from "lucide-react";
import { StaffMember, StaffTask, StaffTaskPriority, StaffTaskStatus } from "@/types";
import { staffService, taskService } from "@/services";
import { cafeRepository } from "@/repositories/cafeRepository";
import { useUIStore } from "@/store";
import { Badge, Button } from "@/components/ui";
import { cn } from "@/lib/utils";

const TASK_COLUMNS: Array<{
  id: StaffTaskStatus;
  title: string;
  next?: StaffTaskStatus;
}> = [
  { id: "backlog", title: "Backlog", next: "todo" },
  { id: "todo", title: "To Do", next: "in_progress" },
  { id: "in_progress", title: "In Progress", next: "review" },
  { id: "review", title: "Review", next: "completed" },
  { id: "completed", title: "Completed" },
];

export default function AdminStaffTasksPage() {
  const pushToast = useUIStore((s) => s.pushToast);

  const [tasks, setTasks] = useState<StaffTask[]>([]);
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [selectedTask, setSelectedTask] = useState<StaffTask | null>(null);
  const [commentText, setCommentText] = useState("");
  const [showNewForm, setShowNewForm] = useState(false);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [assigneeName, setAssigneeName] = useState("Mateo Rossi");
  const [priority, setPriority] = useState<StaffTaskPriority>("medium");
  const [dueDate, setDueDate] = useState("2026-12-10");

  const loadTasks = useCallback(async () => {
    const [tRes, sRes] = await Promise.all([
      taskService.getTasks(),
      staffService.getStaff(),
    ]);
    setTasks(tRes.data);
    setStaff(sRes.data);
    setSelectedTask((prev) =>
      prev ? tRes.data.find((t) => t.id === prev.id) ?? null : null
    );
  }, []);

  useEffect(() => {
    loadTasks();
    return cafeRepository.subscribe(loadTasks);
  }, [loadTasks]);

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      pushToast({ title: "Enter a task title", tone: "warning" });
      return;
    }
    await taskService.createTask({
      title: title.trim(),
      description: description.trim() || "Internal cafe operation task.",
      assigneeName,
      priority,
      dueDate,
      status: "todo",
    });
    setTitle("");
    setDescription("");
    setShowNewForm(false);
    pushToast({ title: "Internal task created", tone: "success" });
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTask || !commentText.trim()) return;
    await taskService.addTaskComment(
      selectedTask.id,
      "Brew & Bite Team",
      commentText
    );
    setCommentText("");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#7C1835]">
            Internal Operations Board
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold text-[#362019]">
            Staff{" "}
            <span className="font-script font-normal text-[#7C1835]">
              Task Board
            </span>
          </h1>
          <p className="mt-1 text-sm text-[#6E5248]">
            Manage internal cafe prep projects, stock checks, photography, and maintenance separately from customer orders.
          </p>
        </div>

        <Button
          type="button"
          variant="primary"
          size="md"
          onClick={() => setShowNewForm((v) => !v)}
        >
          <Plus className="h-4 w-4" />
          {showNewForm ? "Close Form" : "New Staff Task"}
        </Button>
      </div>

      {showNewForm && (
        <form
          onSubmit={handleCreateTask}
          className="rounded-3xl border border-[#362019]/10 bg-[#FFFBF7] p-6 shadow-card grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
        >
          <div className="sm:col-span-2">
            <label className="text-xs font-semibold">Task Title *</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Restock espresso beans & oat milk"
              className="mt-1 w-full rounded-2xl border border-[#362019]/15 bg-white px-3.5 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold">Assign Employee</label>
            <select
              value={assigneeName}
              onChange={(e) => setAssigneeName(e.target.value)}
              className="mt-1 w-full rounded-2xl border border-[#362019]/15 bg-white px-3 py-2 text-sm"
            >
              {staff.map((m) => (
                <option key={m.id} value={m.name}>
                  {m.name} ({m.role})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs font-semibold">Priority</label>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as StaffTaskPriority)}
              className="mt-1 w-full rounded-2xl border border-[#362019]/15 bg-white px-3 py-2 text-sm"
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="urgent">Urgent</option>
            </select>
          </div>
          <div className="sm:col-span-2 lg:col-span-3">
            <label className="text-xs font-semibold">Description</label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Task checklist or context..."
              className="mt-1 w-full rounded-2xl border border-[#362019]/15 bg-white px-3.5 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold">Due Date</label>
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="mt-1 w-full rounded-2xl border border-[#362019]/15 bg-white px-3 py-2 text-sm"
            />
          </div>
          <div className="sm:col-span-2 lg:col-span-4 flex justify-end">
            <Button type="submit" variant="primary" size="md">
              Create Task
            </Button>
          </div>
        </form>
      )}

      {/* 5-Column Task Kanban */}
      <div className="flex gap-4 overflow-x-auto pb-4">
        {TASK_COLUMNS.map((col) => {
          const colTasks = tasks.filter((t) => t.status === col.id);
          return (
            <div
              key={col.id}
              className="flex min-w-[270px] flex-1 flex-col rounded-3xl border border-[#362019]/10 bg-[#FFFBF7] p-4 shadow-card"
            >
              <div className="mb-3 flex items-center justify-between border-b border-[#362019]/10 pb-2.5">
                <h2 className="font-display text-base font-bold text-[#362019]">
                  {col.title}
                </h2>
                <span className="rounded-full bg-[#FFF0E5] px-2.5 py-0.5 text-xs font-bold text-[#7C1835]">
                  {colTasks.length}
                </span>
              </div>

              <div className="space-y-3">
                <AnimatePresence mode="popLayout">
                  {colTasks.map((task) => (
                    <motion.div
                      key={task.id}
                      layout
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      className="rounded-2xl border border-[#362019]/10 bg-[#FFF0E5]/55 p-3.5 space-y-2.5"
                    >
                      <div
                        onClick={() => setSelectedTask(task)}
                        className="cursor-pointer space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <Badge
                            variant={
                              task.priority === "urgent" ||
                              task.priority === "high"
                                ? "burgundy"
                                : "cream"
                            }
                          >
                            {task.priority}
                          </Badge>
                          <span className="inline-flex items-center gap-1 text-[10px] text-[#6E5248]">
                            <Calendar className="h-3 w-3" />
                            {task.dueDate}
                          </span>
                        </div>
                        <h3 className="text-sm font-bold text-[#362019]">
                          {task.title}
                        </h3>
                        <p className="line-clamp-2 text-xs text-[#6E5248]">
                          {task.description}
                        </p>
                      </div>

                      <div className="flex items-center justify-between border-t border-[#362019]/10 pt-2 text-[11px] text-[#6E5248]">
                        <span className="inline-flex items-center gap-1">
                          <User className="h-3 w-3 text-[#7C1835]" />
                          {task.assigneeName}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <MessageSquare className="h-3 w-3" />
                          {task.comments.length}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        {col.next && (
                          <button
                            type="button"
                            onClick={() =>
                              taskService.updateTaskStatus(task.id, col.next!)
                            }
                            className="flex flex-1 items-center justify-center gap-1 rounded-full bg-[#7C1835] py-1.5 text-[11px] font-semibold text-white hover:bg-[#5E1027] cursor-pointer"
                          >
                            <span>Advance</span>
                            <ArrowRight className="h-3 w-3" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => taskService.deleteTask(task.id)}
                          aria-label={`Delete task ${task.title}`}
                          className="rounded-full p-1.5 text-[#6E5248] hover:text-[#7C1835] cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            </div>
          );
        })}
      </div>

      {/* Task Details & Comments Modal */}
      {selectedTask && (
        <div
          onClick={() => setSelectedTask(null)}
          className="fixed inset-0 z-[90] flex items-center justify-center bg-[#362019]/50 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-3xl border border-[#362019]/10 bg-[#FFFBF7] p-6 shadow-editorial space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <Badge variant="burgundy">{selectedTask.priority}</Badge>
                <h3 className="mt-2 font-display text-2xl font-bold text-[#362019]">
                  {selectedTask.title}
                </h3>
                <p className="mt-1 text-xs text-[#6E5248]">
                  Assigned to {selectedTask.assigneeName} • Due{" "}
                  {selectedTask.dueDate}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedTask(null)}
                className={cn(
                  "rounded-full border border-[#362019]/15 px-3 py-1 text-xs font-semibold cursor-pointer"
                )}
              >
                Close
              </button>
            </div>

            <p className="text-sm text-[#362019]">{selectedTask.description}</p>

            <div className="space-y-2 border-t border-[#362019]/10 pt-3">
              <p className="text-xs font-bold uppercase tracking-wider text-[#7C1835]">
                Team Comments ({selectedTask.comments.length})
              </p>
              <div className="max-h-40 space-y-2 overflow-y-auto">
                {selectedTask.comments.length === 0 ? (
                  <p className="text-xs text-[#6E5248]">No comments yet.</p>
                ) : (
                  selectedTask.comments.map((c) => (
                    <div
                      key={c.id}
                      className="rounded-2xl bg-[#FFF0E5] p-3 text-xs"
                    >
                      <p className="font-bold text-[#362019]">
                        {c.authorName}{" "}
                        <span className="font-normal text-[#6E5248]">
                          • {c.createdAt}
                        </span>
                      </p>
                      <p className="mt-0.5 text-[#362019]">{c.text}</p>
                    </div>
                  ))
                )}
              </div>

              <form onSubmit={handleAddComment} className="flex gap-2 pt-1">
                <input
                  type="text"
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder="Write a task update..."
                  className="flex-1 rounded-full border border-[#362019]/15 bg-white px-4 py-2 text-xs"
                />
                <Button type="submit" variant="primary" size="sm">
                  Post
                </Button>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
