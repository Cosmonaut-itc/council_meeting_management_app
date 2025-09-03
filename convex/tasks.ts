import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { getCurrentUser } from "./users";

export const getAllTasks = query({
  args: {},
  handler: async (ctx) => {
    const currentUser = await ctx.runQuery(getCurrentUser, {});
    if (!currentUser) throw new Error("Not authenticated");

    const tasks = await ctx.db.query("tasks").order("desc").collect();
    
    return Promise.all(tasks.map(async (task) => {
      const assignedTo = await ctx.db.get(task.assignedTo);
      const assignedBy = await ctx.db.get(task.assignedBy);
      const meeting = await ctx.db.get(task.meetingId);
      
      return {
        ...task,
        assignedTo,
        assignedBy,
        meeting,
      };
    }));
  },
});

export const getTasksByUser = query({
  args: { userId: v.optional(v.id("users")) },
  handler: async (ctx, args) => {
    const currentUser = await ctx.runQuery(getCurrentUser, {});
    if (!currentUser) throw new Error("Not authenticated");

    const targetUserId = args.userId || currentUser._id;
    
    const tasks = await ctx.db
      .query("tasks")
      .withIndex("by_assigned_to", (q) => q.eq("assignedTo", targetUserId))
      .order("desc")
      .collect();

    return Promise.all(tasks.map(async (task) => {
      const assignedTo = await ctx.db.get(task.assignedTo);
      const assignedBy = await ctx.db.get(task.assignedBy);
      const meeting = await ctx.db.get(task.meetingId);
      
      return {
        ...task,
        assignedTo,
        assignedBy,
        meeting,
      };
    }));
  },
});

export const getTasksByMeeting = query({
  args: { meetingId: v.id("meetings") },
  handler: async (ctx, args) => {
    const currentUser = await ctx.runQuery(getCurrentUser, {});
    if (!currentUser) throw new Error("Not authenticated");

    const tasks = await ctx.db
      .query("tasks")
      .withIndex("by_meeting", (q) => q.eq("meetingId", args.meetingId))
      .collect();

    return Promise.all(tasks.map(async (task) => {
      const assignedTo = await ctx.db.get(task.assignedTo);
      const assignedBy = await ctx.db.get(task.assignedBy);
      
      return {
        ...task,
        assignedTo,
        assignedBy,
      };
    }));
  },
});

export const createTask = mutation({
  args: {
    title: v.string(),
    description: v.optional(v.string()),
    assignedTo: v.id("users"),
    meetingId: v.id("meetings"),
    priority: v.union(v.literal("low"), v.literal("medium"), v.literal("high")),
    dueDate: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const currentUser = await ctx.runQuery(getCurrentUser, {});
    if (!currentUser || currentUser.role !== "mediator") {
      throw new Error("Only mediators can create tasks");
    }

    const taskId = await ctx.db.insert("tasks", {
      ...args,
      assignedBy: currentUser._id,
      status: "pending",
      strikes: 0,
      createdAt: Date.now(),
    });

    // Record task creation in history
    await ctx.db.insert("taskHistory", {
      taskId,
      action: "created",
      performedBy: currentUser._id,
      newStatus: "pending",
      timestamp: Date.now(),
    });

    return taskId;
  },
});

export const updateTaskStatus = mutation({
  args: {
    taskId: v.id("tasks"),
    status: v.union(v.literal("pending"), v.literal("completed"), v.literal("strike")),
    notes: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const currentUser = await ctx.runQuery(getCurrentUser, {});
    if (!currentUser || currentUser.role !== "mediator") {
      throw new Error("Only mediators can update task status");
    }

    const task = await ctx.db.get(args.taskId);
    if (!task) throw new Error("Task not found");

    const previousStatus = task.status;
    const updates: any = { status: args.status };

    if (args.status === "completed") {
      updates.completedAt = Date.now();
    } else if (args.status === "strike") {
      updates.strikes = task.strikes + 1;
    }

    await ctx.db.patch(args.taskId, updates);

    // Record status change in history
    await ctx.db.insert("taskHistory", {
      taskId: args.taskId,
      action: args.status === "completed" ? "completed" : "strike",
      performedBy: currentUser._id,
      previousStatus,
      newStatus: args.status,
      notes: args.notes,
      timestamp: Date.now(),
    });
  },
});

export const getTaskHistory = query({
  args: { taskId: v.id("tasks") },
  handler: async (ctx, args) => {
    const currentUser = await ctx.runQuery(getCurrentUser, {});
    if (!currentUser) throw new Error("Not authenticated");

    const history = await ctx.db
      .query("taskHistory")
      .withIndex("by_task", (q) => q.eq("taskId", args.taskId))
      .order("desc")
      .collect();

    return Promise.all(history.map(async (entry) => {
      const performedBy = await ctx.db.get(entry.performedBy);
      return {
        ...entry,
        performedBy,
      };
    }));
  },
});

export const getTasksCalendarView = query({
  args: {
    startDate: v.number(),
    endDate: v.number(),
    userId: v.optional(v.id("users")),
  },
  handler: async (ctx, args) => {
    const currentUser = await ctx.runQuery(getCurrentUser, {});
    if (!currentUser) throw new Error("Not authenticated");

    let tasksQuery = ctx.db.query("tasks");
    
    if (args.userId) {
      tasksQuery = tasksQuery.withIndex("by_assigned_to", (q) => q.eq("assignedTo", args.userId));
    }

    const tasks = await tasksQuery.collect();
    
    // Filter tasks by date range
    const filteredTasks = tasks.filter(task => {
      const taskDate = task.dueDate || task.createdAt;
      return taskDate >= args.startDate && taskDate <= args.endDate;
    });

    return Promise.all(filteredTasks.map(async (task) => {
      const assignedTo = await ctx.db.get(task.assignedTo);
      const assignedBy = await ctx.db.get(task.assignedBy);
      const meeting = await ctx.db.get(task.meetingId);
      
      return {
        ...task,
        assignedTo,
        assignedBy,
        meeting,
      };
    }));
  },
});
