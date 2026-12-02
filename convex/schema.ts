import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export const toolCategories = [
  "power tools",
  "garden",
  "kitchen",
  "camping",
  "automotive",
  "cleaning",
  "other",
] as const;

export default defineSchema({
  users: defineTable({
    clerkId: v.string(),
    email: v.optional(v.string()),
    name: v.optional(v.string()),
    role: v.union(v.literal("user"), v.literal("admin")),
    trusted: v.boolean(),
    createdAt: v.number(),
  }).index("by_clerkId", ["clerkId"]),

  tools: defineTable({
    ownerUserId: v.id("users"),
    name: v.string(),
    category: v.string(),
    condition: v.string(),
    description: v.string(),
    createdAt: v.number(),
  })
    .index("by_owner", ["ownerUserId"])
    .index("by_category", ["category"]),

  requests: defineTable({
    toolId: v.id("tools"),
    borrowerUserId: v.id("users"),
    lenderUserId: v.id("users"),
    startDate: v.string(),
    endDate: v.string(),
    status: v.union(
      v.literal("pending"),
      v.literal("approved"),
      v.literal("declined"),
      v.literal("cancelled"),
    ),
    createdAt: v.number(),
    decidedAt: v.optional(v.number()),
  })
    .index("by_tool", ["toolId"])
    .index("by_borrower", ["borrowerUserId"])
    .index("by_lender", ["lenderUserId"])
    .index("by_lender_status", ["lenderUserId", "status"]),

  loans: defineTable({
    toolId: v.id("tools"),
    borrowerUserId: v.id("users"),
    lenderUserId: v.id("users"),
    requestId: v.id("requests"),
    startDate: v.string(),
    endDate: v.string(),
    status: v.union(v.literal("active"), v.literal("returned")),
    returnedAt: v.optional(v.number()),
    createdAt: v.number(),
  })
    .index("by_tool", ["toolId"])
    .index("by_borrower", ["borrowerUserId"])
    .index("by_lender", ["lenderUserId"])
    .index("by_status", ["status"]),

  reminderLog: defineTable({
    loanId: v.id("loans"),
    dateKey: v.string(),
    channel: v.string(),
    status: v.union(v.literal("sent"), v.literal("error")),
    detail: v.optional(v.string()),
    createdAt: v.number(),
  }).index("by_loan_date", ["loanId", "dateKey"]),

  auditLog: defineTable({
    actorUserId: v.optional(v.id("users")),
    action: v.string(),
    targetId: v.string(),
    detail: v.optional(v.string()),
    createdAt: v.number(),
  }),
});
