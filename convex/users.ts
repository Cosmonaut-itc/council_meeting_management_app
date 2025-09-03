import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";

export const getCurrentUser = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return null;
    
    const authUser = await ctx.db.get(userId);
    if (!authUser) return null;

    const user = await ctx.db
      .query("users")
      .withIndex("by_email", (q) => q.eq("email", authUser.email!))
      .first();

    return user;
  },
});

export const getAllUsers = query({
  args: {},
  handler: async (ctx) => {
    const currentUser = await ctx.runQuery(getCurrentUser, {});
    if (!currentUser) throw new Error("Not authenticated");

    return await ctx.db.query("users").filter((q) => q.eq(q.field("isActive"), true)).collect();
  },
});

export const createUser = mutation({
  args: {
    name: v.string(),
    email: v.string(),
    role: v.union(v.literal("mediator"), v.literal("council_member")),
  },
  handler: async (ctx, args) => {
    const currentUser = await ctx.runQuery(getCurrentUser, {});
    if (!currentUser || currentUser.role !== "mediator") {
      throw new Error("Only mediators can create users");
    }

    const existingUser = await ctx.db
      .query("users")
      .withIndex("by_email", (q) => q.eq("email", args.email))
      .first();

    if (existingUser) {
      throw new Error("User with this email already exists");
    }

    return await ctx.db.insert("users", {
      ...args,
      isActive: true,
    });
  },
});

export const updateUserRole = mutation({
  args: {
    userId: v.id("users"),
    role: v.union(v.literal("mediator"), v.literal("council_member")),
  },
  handler: async (ctx, args) => {
    const currentUser = await ctx.runQuery(getCurrentUser, {});
    if (!currentUser || currentUser.role !== "mediator") {
      throw new Error("Only mediators can update user roles");
    }

    await ctx.db.patch(args.userId, { role: args.role });
  },
});
