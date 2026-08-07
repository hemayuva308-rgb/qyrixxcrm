import { describe, it, expect } from "vitest";
import { calculateLeadScore, scoreLabel, isStale } from "@/lib/scoring";

describe("calculateLeadScore", () => {
  it("gives a low score to a brand new cold lead", () => {
    const score = calculateLeadScore(
      { priority: "COLD", status: "NEW", createdAt: new Date() },
      []
    );
    expect(score).toBeLessThan(20);
  });

  it("gives a high score to a hot, qualified lead with recent engagement", () => {
    const score = calculateLeadScore(
      { priority: "HOT", status: "QUALIFIED", createdAt: new Date() },
      [
        { date: new Date(), status: "DONE" },
        { date: new Date(Date.now() - 86_400_000), status: "DONE" },
      ]
    );
    expect(score).toBeGreaterThan(70);
  });

  it("caps the score at 100", () => {
    const followUps = Array.from({ length: 20 }, () => ({
      date: new Date(),
      status: "DONE" as const,
    }));
    const score = calculateLeadScore(
      { priority: "HOT", status: "CONVERTED", createdAt: new Date() },
      followUps
    );
    expect(score).toBeLessThanOrEqual(100);
  });

  it("scores LOST leads at the floor regardless of priority", () => {
    const score = calculateLeadScore(
      { priority: "HOT", status: "LOST", createdAt: new Date() },
      []
    );
    expect(score).toBeLessThan(40); // priority points remain, but status contributes 0
  });
});

describe("scoreLabel", () => {
  it("labels high scores as Hot", () => {
    expect(scoreLabel(90).label).toBe("Hot");
  });
  it("labels mid scores as Warm", () => {
    expect(scoreLabel(50).label).toBe("Warm");
  });
  it("labels low scores as Cold", () => {
    expect(scoreLabel(10).label).toBe("Cold");
  });
});

describe("isStale", () => {
  it("treats leads with no activity as stale", () => {
    expect(isStale(null)).toBe(true);
  });
  it("treats recent activity as not stale", () => {
    expect(isStale(new Date(), 14)).toBe(false);
  });
  it("treats activity older than the threshold as stale", () => {
    const twentyDaysAgo = new Date(Date.now() - 20 * 86_400_000);
    expect(isStale(twentyDaysAgo, 14)).toBe(true);
  });
});
