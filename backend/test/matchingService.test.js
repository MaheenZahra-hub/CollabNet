import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildSanitizedMatchingProfile,
  computeDeterministicOpportunityMatch,
  validateAndHydrateRecommendations,
  buildFallbackRecommendations,
  generateOpportunityRecommendations,
} from "../src/services/matchingService.js";
import { buildOpportunityMatchingPrompt } from "../src/prompts/matchingPrompt.js";

const SAMPLE_OPPORTUNITIES = [
  {
    id: "opp-ai-1",
    title: "AI & ML Research Fellowship",
    organization: "Lahore AI Lab",
    category: "fellowship",
    description: "Work on Python NLP pipelines and PyTorch experiments.",
    eligibility: "BSCS / Undergraduate students",
    skills: ["Python", "PyTorch", "Machine Learning"],
    location: "Remote",
    isRemote: true,
    deadline: "2027-02-15T23:59:59.000Z",
    applicationUrl: "https://example.org/apply/ai-fellowship",
    source: {
      sourceType: "verified_org",
      sourceName: "Lahore AI Lab",
      sourceUrl: "https://example.org/ai-fellowship",
    },
    verificationStatus: "verified",
    publicationStatus: "published",
    isExpired: false,
  },
  {
    id: "opp-web-2",
    title: "Frontend React Internship",
    organization: "CivicTech Studio",
    category: "internship",
    description: "Build accessible React and Tailwind interfaces.",
    eligibility: "Undergraduate students",
    skills: ["React", "JavaScript", "Tailwind CSS"],
    location: "Hybrid",
    isRemote: false,
    deadline: "2027-01-30T23:59:59.000Z",
    applicationUrl: "https://example.org/apply/react-intern",
    source: {
      sourceType: "verified_org",
      sourceName: "CivicTech Studio",
      sourceUrl: "https://example.org/react-intern",
    },
    verificationStatus: "verified",
    publicationStatus: "published",
    isExpired: false,
  },
];

describe("Issue 9.2 — AI Opportunity Matching & Recommendation Service", () => {
  it("ranks distinct student skill/interest profiles differently and identifies gaps", () => {
    const mlStudent = buildSanitizedMatchingProfile({
      degree: "BSCS",
      skills: ["Python", "Machine Learning"],
      interests: ["AI", "Research"],
      careerGoals: "ML Engineer",
    });

    const uiStudent = buildSanitizedMatchingProfile({
      degree: "BSCS",
      skills: ["React", "JavaScript"],
      interests: ["UI/UX", "Frontend"],
      careerGoals: "Frontend Developer",
    });

    const mlOnAi = computeDeterministicOpportunityMatch(mlStudent, SAMPLE_OPPORTUNITIES[0]);
    const uiOnAi = computeDeterministicOpportunityMatch(uiStudent, SAMPLE_OPPORTUNITIES[0]);
    const uiOnWeb = computeDeterministicOpportunityMatch(uiStudent, SAMPLE_OPPORTUNITIES[1]);

    assert.ok(mlOnAi.fitScore > uiOnAi.fitScore, "ML profile should score higher on AI role");
    assert.ok(uiOnWeb.fitScore > uiOnAi.fitScore, "Frontend profile should rank React role above AI role");
    assert.ok(mlOnAi.matchedSkills.includes("Python"));
    assert.ok(mlOnAi.skillGaps.includes("PyTorch"));
  });

  it("rejects non-existent IDs and hydrates links/deadlines strictly from stored records", () => {
    const student = buildSanitizedMatchingProfile({
      skills: ["Python", "React"],
      interests: ["Software"],
    });

    const tamperedAiOutput = [
      {
        opportunityId: "non-existent-id-999",
        fitScore: 99,
        matchedSkills: ["Python"],
        skillGaps: [],
        explanation: "Hallucinated opportunity.",
        applicationUrl: "https://malicious.example.com/fake",
        deadline: "1999-01-01T00:00:00.000Z",
      },
      {
        opportunityId: "opp-web-2",
        fitScore: 88,
        matchedSkills: ["React"],
        skillGaps: ["Tailwind CSS"],
        explanation: "Strong React match with Tailwind CSS to learn.",
        applicationUrl: "https://tampered.example.com/wrong",
        deadline: "2099-12-31T23:59:59.000Z",
      },
    ];

    const hydrated = validateAndHydrateRecommendations(
      tamperedAiOutput,
      SAMPLE_OPPORTUNITIES,
      student
    );

    assert.equal(hydrated.length, 1);
    assert.equal(hydrated[0].opportunityId, "opp-web-2");
    assert.equal(
      hydrated[0].applicationUrl,
      "https://example.org/apply/react-intern"
    );
    assert.equal(hydrated[0].deadline, "2027-01-30T23:59:59.000Z");
  });

  it("handles empty opportunity datasets cleanly", () => {
    const student = buildSanitizedMatchingProfile({ skills: ["Python"] });
    const fallback = buildFallbackRecommendations([], student);
    assert.deepEqual(fallback, []);
  });

  it("handles incomplete student profiles without crashing", () => {
    const sparseProfile = buildSanitizedMatchingProfile({});
    const recs = buildFallbackRecommendations(SAMPLE_OPPORTUNITIES, sparseProfile);

    assert.equal(recs.length, 2);
    for (const rec of recs) {
      assert.ok(rec.fitScore >= 0 && rec.fitScore <= 45);
      assert.ok(typeof rec.explanation === "string" && rec.explanation.length > 0);
    }
  });

  it("builds a prompt containing only sanitized profile and candidate IDs", () => {
    const prompt = buildOpportunityMatchingPrompt({
      studentProfile: {
        email: "secret-private-field@university.edu",
        skills: ["C++"],
        interests: ["Compilers"],
      },
      candidates: SAMPLE_OPPORTUNITIES,
    });

    assert.ok(prompt.includes("opp-ai-1"));
    assert.ok(prompt.includes("opp-web-2"));
    assert.ok(!prompt.includes("secret-private-field@university.edu"));
  });

  it("falls back cleanly when AI service fails", async () => {
    const failingGenerator = async () => {
      throw new Error("Simulated Gemini 503 outage");
    };

    const output = await generateOpportunityRecommendations({
      studentDoc: { skills: ["Python"], interests: ["AI"] },
      verifiedOpportunities: SAMPLE_OPPORTUNITIES,
      generateJsonFn: failingGenerator,
    });

    assert.equal(output.meta.usedFallback, true);
    assert.ok(output.recommendations.length > 0);
    assert.equal(output.recommendations[0].opportunityId, "opp-ai-1");
  });
});