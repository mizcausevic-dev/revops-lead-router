import { describe, expect, test } from "vitest";

import { bottleneckLane, payload, queue, routingRules, summary, verification } from "./services/leadRouterService";

describe("revops-lead-router", () => {
  test("summary exposes speed-to-lead and queue pressure", () => {
    const stats = summary();
    expect(stats.leadCount).toBe(5);
    expect(stats.averageLatencyMinutes).toBeGreaterThan(0);
    expect(stats.criticalCount).toBeGreaterThan(0);
  });

  test("routing rules and bottlenecks stay commercially legible", () => {
    expect(routingRules().length).toBe(3);
    for (const lane of bottleneckLane()) {
      expect(lane.blockedLeads).toBe(lane.leadIds.length);
      expect(queue().map((lead) => lead.id)).toEqual(expect.arrayContaining(lane.leadIds));
    }
    expect(bottleneckLane().reduce((total, lane) => total + lane.blockedLeads, 0)).toBeLessThanOrEqual(summary().leadCount);
  });

  test("priority queue lists critical leads first", () => {
    expect(queue().slice(0, 2).map((lead) => lead.account)).toEqual(["Atlas Retail Group", "Oak Street Advisors"]);
  });

  test("payload bundles the full operator surface", () => {
    expect(queue().length).toBe(5);
    expect(verification().length).toBe(3);
    expect(payload()).toHaveProperty("dashboard");
    expect(payload()).toHaveProperty("rules");
  });
});

