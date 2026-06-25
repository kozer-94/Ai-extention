import {
  PLANNING_PROTOCOL,
  EXECUTION_PROTOCOL,
  SURGICAL_PROTOCOL,
  REASONING_PROTOCOL,
} from "../../../core/prompts/protocolRegistry";

describe("Protocol Registry", () => {
  it("exports PLANNING_PROTOCOL as a non-empty string", () => {
    expect(typeof PLANNING_PROTOCOL).toBe("string");
    expect(PLANNING_PROTOCOL.length).toBeGreaterThan(0);
  });

  it("exports EXECUTION_PROTOCOL as a non-empty string", () => {
    expect(typeof EXECUTION_PROTOCOL).toBe("string");
    expect(EXECUTION_PROTOCOL.length).toBeGreaterThan(0);
  });

  it("exports SURGICAL_PROTOCOL as a non-empty string", () => {
    expect(typeof SURGICAL_PROTOCOL).toBe("string");
    expect(SURGICAL_PROTOCOL.length).toBeGreaterThan(0);
  });

  it("exports REASONING_PROTOCOL as a non-empty string", () => {
    expect(typeof REASONING_PROTOCOL).toBe("string");
    expect(REASONING_PROTOCOL.length).toBeGreaterThan(0);
  });

  it("PLANNING_PROTOCOL contains planning-specific content", () => {
    expect(PLANNING_PROTOCOL).toContain("PLANNING MODE");
    expect(PLANNING_PROTOCOL).toContain("ROADMAP");
  });

  it("EXECUTION_PROTOCOL contains execution-specific content", () => {
    expect(EXECUTION_PROTOCOL).toContain("EXECUTION MODE");
    expect(EXECUTION_PROTOCOL).toContain("IMPLEMENTATION");
  });

  it("SURGICAL_PROTOCOL contains surgical-specific content", () => {
    expect(SURGICAL_PROTOCOL).toContain("SURGICAL EDIT MODE");
    expect(SURGICAL_PROTOCOL).toContain("PRE-EDIT CHECKLIST");
  });

  it("REASONING_PROTOCOL contains reasoning-specific content", () => {
    expect(REASONING_PROTOCOL).toContain("REASONING MODE");
    expect(REASONING_PROTOCOL).toContain("TRADEOFFS");
  });

  it("all protocols have distinct content", () => {
    const protos = [
      PLANNING_PROTOCOL,
      EXECUTION_PROTOCOL,
      SURGICAL_PROTOCOL,
      REASONING_PROTOCOL,
    ];
    const unique = new Set(protos);
    expect(unique.size).toBe(4);
  });
});
