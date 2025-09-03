import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { api } from "./_generated/api";

export const getAccordsByMeeting = query({
	args: { meetingId: v.id("meetings") },
	returns: v.any(),
	handler: async (ctx, args) => {
		const currentUser = await ctx.runQuery(api.users.getCurrentUser);
		if (!currentUser) throw new Error("Not authenticated");

		const accords = await ctx.db
			.query("accords")
			.withIndex("by_meeting", (q) => q.eq("meetingId", args.meetingId))
			.collect();

		return Promise.all(
			accords.map(async (accord) => {
				const proposedBy = await ctx.db.get(accord.proposedBy);
				const votesWithUsers = await Promise.all(
					accord.votes.map(async (vote) => {
						const user = await ctx.db.get(vote.userId);
						return { ...vote, user };
					}),
				);

				return {
					...accord,
					proposedBy,
					votes: votesWithUsers,
				};
			}),
		);
	},
});

export const createAccord = mutation({
	args: {
		title: v.string(),
		description: v.string(),
		meetingId: v.id("meetings"),
	},
	returns: v.id("accords"),
	handler: async (ctx, args) => {
		const currentUser: any = await ctx.runQuery(api.users.getCurrentUser);
		if (!currentUser) throw new Error("Not authenticated");

		return await ctx.db.insert("accords", {
			...args,
			proposedBy: currentUser._id,
			status: "proposed",
			votes: [],
			createdAt: Date.now(),
		});
	},
});

export const voteOnAccord = mutation({
	args: {
		accordId: v.id("accords"),
		vote: v.union(
			v.literal("approve"),
			v.literal("reject"),
			v.literal("abstain"),
		),
	},
	returns: v.null(),
	handler: async (ctx, args) => {
		const currentUser = await ctx.runQuery(api.users.getCurrentUser);
		if (!currentUser) throw new Error("Not authenticated");

		const accord = await ctx.db.get(args.accordId);
		if (!accord) throw new Error("Accord not found");

		// Remove any existing vote from this user
		const filteredVotes = accord.votes.filter(
			(v) => v.userId !== currentUser._id,
		);

		// Add new vote
		const newVotes = [
			...filteredVotes,
			{
				userId: currentUser._id,
				vote: args.vote,
				timestamp: Date.now(),
			},
		];

		await ctx.db.patch(args.accordId, { votes: newVotes });
		return null;
	},
});

export const updateAccordStatus = mutation({
	args: {
		accordId: v.id("accords"),
		status: v.union(
			v.literal("proposed"),
			v.literal("approved"),
			v.literal("rejected"),
		),
	},
	returns: v.null(),
	handler: async (ctx, args) => {
		const currentUser = await ctx.runQuery(api.users.getCurrentUser);
		if (!currentUser || currentUser.role !== "mediator") {
			throw new Error("Only mediators can update accord status");
		}

		await ctx.db.patch(args.accordId, { status: args.status });
		return null;
	},
});
