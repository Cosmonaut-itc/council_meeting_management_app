import { convexAuth, getAuthUserId } from "@convex-dev/auth/server";
import { Password } from "@convex-dev/auth/providers/Password";
import { Anonymous } from "@convex-dev/auth/providers/Anonymous";
import { query } from "./_generated/server";

export const { auth, signIn, signOut, store, isAuthenticated } = convexAuth({
	providers: [Password, Anonymous],
	callbacks: {
		afterUserCreatedOrUpdated: async (ctx, args) => {
			// Set default values for required fields if they don't exist
			const user = await ctx.db.get(args.userId);
			if (user && (!user.name || !user.role || user.isActive === undefined)) {
				await ctx.db.patch(args.userId, {
					name: user.name || user.email?.split("@")[0] || "User",
					role: user.role || "council_member",
					isActive: user.isActive !== undefined ? user.isActive : true,
				});
			}
		},
	},
});

export const loggedInUser = query({
	handler: async (ctx) => {
		const userId = await getAuthUserId(ctx);
		if (!userId) {
			return null;
		}
		const user = await ctx.db.get(userId);
		if (!user) {
			return null;
		}
		return user;
	},
});
