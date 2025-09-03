import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import { authTables } from "@convex-dev/auth/server";

const applicationTables = {
	users: defineTable({
		name: v.optional(v.string()),
		email: v.optional(v.string()),
		emailVerificationTime: v.optional(v.number()),
		image: v.optional(v.string()),
		role: v.optional(
			v.union(v.literal("mediator"), v.literal("council_member")),
		),
		isActive: v.optional(v.boolean()),
		// Standard auth fields that Convex Auth needs
		isAnonymous: v.optional(v.boolean()),
	}).index("by_email", ["email"]),

	meetings: defineTable({
		title: v.string(),
		date: v.number(),
		status: v.union(
			v.literal("scheduled"),
			v.literal("in_progress"),
			v.literal("completed"),
		),
		mediatorId: v.id("users"),
		attendees: v.array(v.id("users")),
		memo: v.optional(v.string()),
		createdAt: v.number(),
	}).index("by_date", ["date"]),

	tasks: defineTable({
		title: v.string(),
		description: v.optional(v.string()),
		assignedTo: v.id("users"),
		assignedBy: v.id("users"),
		meetingId: v.id("meetings"),
		priority: v.union(v.literal("low"), v.literal("medium"), v.literal("high")),
		status: v.union(
			v.literal("pending"),
			v.literal("completed"),
			v.literal("strike"),
		),
		dueDate: v.optional(v.number()),
		completedAt: v.optional(v.number()),
		strikes: v.number(),
		createdAt: v.number(),
	})
		.index("by_assigned_to", ["assignedTo"])
		.index("by_meeting", ["meetingId"])
		.index("by_status", ["status"])
		.index("by_due_date", ["dueDate"]),

	accords: defineTable({
		title: v.string(),
		description: v.string(),
		meetingId: v.id("meetings"),
		proposedBy: v.id("users"),
		status: v.union(
			v.literal("proposed"),
			v.literal("approved"),
			v.literal("rejected"),
		),
		votes: v.array(
			v.object({
				userId: v.id("users"),
				vote: v.union(
					v.literal("approve"),
					v.literal("reject"),
					v.literal("abstain"),
				),
				timestamp: v.number(),
			}),
		),
		createdAt: v.number(),
	}).index("by_meeting", ["meetingId"]),

	taskHistory: defineTable({
		taskId: v.id("tasks"),
		action: v.union(
			v.literal("created"),
			v.literal("completed"),
			v.literal("strike"),
			v.literal("reassigned"),
		),
		performedBy: v.id("users"),
		previousStatus: v.optional(v.string()),
		newStatus: v.string(),
		notes: v.optional(v.string()),
		timestamp: v.number(),
	}).index("by_task", ["taskId"]),
};

export default defineSchema({
	...authTables,
	...applicationTables,
});
