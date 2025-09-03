import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { api } from "./_generated/api";

export const getAllMeetings = query({
	args: {},
	returns: v.any(),
	handler: async (ctx) => {
		const currentUser = await ctx.runQuery(api.users.getCurrentUser);
		if (!currentUser) throw new Error("Not authenticated");

		const meetings = await ctx.db.query("meetings").order("desc").collect();
		return Promise.all(
			meetings.map(async (meeting) => {
				const mediator = await ctx.db.get(meeting.mediatorId);
				const attendeeDetails = await Promise.all(
					meeting.attendees.map((id) => ctx.db.get(id)),
				);
				return {
					...meeting,
					mediator,
					attendeeDetails: attendeeDetails.filter(Boolean),
				};
			}),
		);
	},
});

export const getMeetingById = query({
	args: { meetingId: v.id("meetings") },
	returns: v.any(),
	handler: async (ctx, args) => {
		const currentUser = await ctx.runQuery(api.users.getCurrentUser);
		if (!currentUser) throw new Error("Not authenticated");

		const meeting = await ctx.db.get(args.meetingId);
		if (!meeting) return null;

		const mediator = await ctx.db.get(meeting.mediatorId);
		const attendeeDetails = await Promise.all(
			meeting.attendees.map((id) => ctx.db.get(id)),
		);
		return {
			...meeting,
			mediator,
			attendeeDetails: attendeeDetails.filter(Boolean),
		};
	},
});

export const createMeeting = mutation({
	args: {
		title: v.string(),
		date: v.number(),
		attendees: v.array(v.id("users")),
		memo: v.optional(v.string()),
	},
	returns: v.id("meetings"),
	handler: async (ctx, args) => {
		const currentUser: any = await ctx.runQuery(api.users.getCurrentUser);
		if (!currentUser || currentUser.role !== "mediator") {
			throw new Error("Only mediators can create meetings");
		}

		return await ctx.db.insert("meetings", {
			...args,
			mediatorId: currentUser._id,
			status: "scheduled",
			createdAt: Date.now(),
		});
	},
});

export const updateMeetingStatus = mutation({
	args: {
		meetingId: v.id("meetings"),
		status: v.union(
			v.literal("scheduled"),
			v.literal("in_progress"),
			v.literal("completed"),
		),
	},
	returns: v.null(),
	handler: async (ctx, args) => {
		const currentUser = await ctx.runQuery(api.users.getCurrentUser);
		if (!currentUser || currentUser.role !== "mediator") {
			throw new Error("Only mediators can update meeting status");
		}
		await ctx.db.patch(args.meetingId, { status: args.status });
		return null;
	},
});

export const updateMeetingMemo = mutation({
	args: {
		meetingId: v.id("meetings"),
		memo: v.string(),
	},
	returns: v.null(),
	handler: async (ctx, args) => {
		const currentUser = await ctx.runQuery(api.users.getCurrentUser);
		if (!currentUser || currentUser.role !== "mediator") {
			throw new Error("Only mediators can update meeting memos");
		}
		await ctx.db.patch(args.meetingId, { memo: args.memo });
		return null;
	},
});
