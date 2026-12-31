import type { FeedSource } from "@/lib/database.types";

export const DEFAULT_NEW_SOURCE_PROVIDER: FeedSource["provider"] = "Hacker News";

export const DEFAULT_GITHUB_DAYS = 14;
export const DEFAULT_GITHUB_MIN_STARS = 100;
export const DEFAULT_GITHUB_LIMIT = 12;
export const DEFAULT_GITHUB_LANGUAGES = ["TypeScript", "Python", "Rust"];
export const DEFAULT_GITHUB_FALLBACK_TOPICS = ["ai-agents", "llm", "developer-tools"];

export const DEFAULT_GITHUB_RELEASES_DAYS = 30;
export const DEFAULT_GITHUB_RELEASES_MIN_STARS = 1000;
export const DEFAULT_GITHUB_RELEASES_LIMIT = 12;
export const DEFAULT_GITHUB_RELEASES_LANGUAGES = ["TypeScript", "Python", "Rust"];

export const DEFAULT_GITHUB_SECURITY_ECOSYSTEMS: NonNullable<FeedSource["config"]["securityEcosystems"]> = [
  "npm",
  "pip",
  "go",
  "rust",
  "actions",
];
export const DEFAULT_GITHUB_SECURITY_MIN_SEVERITY: NonNullable<FeedSource["config"]["minSeverity"]> = "high";
export const DEFAULT_GITHUB_SECURITY_MIN_CVSS = 7;
export const DEFAULT_GITHUB_SECURITY_DAYS = 14;
export const DEFAULT_GITHUB_SECURITY_LIMIT = 20;

export const DEFAULT_HACKER_NEWS_FEED: NonNullable<FeedSource["config"]["hnFeed"]> = "top";
export const DEFAULT_HACKER_NEWS_MIN_SCORE = 50;
export const DEFAULT_HACKER_NEWS_LIMIT = 15;
export const DEFAULT_HACKER_NEWS_INCLUDE_DISCUSSIONS = true;

export const DEFAULT_ARXIV_CATEGORIES = ["cs.AI", "cs.LG", "cs.CL", "cs.SE", "cs.CR"];
export const DEFAULT_ARXIV_SEARCH_IN: NonNullable<FeedSource["config"]["arxivSearchIn"]> = "abstract";
export const DEFAULT_ARXIV_SORT: NonNullable<FeedSource["config"]["arxivSort"]> = "submittedDate";
export const DEFAULT_ARXIV_DAYS = 14;
export const DEFAULT_ARXIV_LIMIT = 15;

export const DEFAULT_HUGGING_FACE_HUB_TYPE: NonNullable<FeedSource["config"]["hubType"]> = "models";
export const DEFAULT_HUGGING_FACE_SORT: NonNullable<FeedSource["config"]["sort"]> = "trendingScore";
export const DEFAULT_HUGGING_FACE_LIMIT = 12;
export const DEFAULT_HUGGING_FACE_TAGS = ["text-generation", "image-text-to-text"];

export const DEFAULT_DEVTO_FEED: NonNullable<FeedSource["config"]["devToFeed"]> = "top";
export const DEFAULT_DEVTO_MIN_REACTIONS = 15;
export const DEFAULT_DEVTO_DAYS = 7;
export const DEFAULT_DEVTO_LIMIT = 15;
export const DEFAULT_DEVTO_TAGS = ["ai", "programming", "webdev", "opensource"];

export const DEFAULT_STACK_OVERFLOW_SORT: NonNullable<FeedSource["config"]["stackOverflowSort"]> = "hot";
export const DEFAULT_STACK_OVERFLOW_MIN_SCORE = 3;
export const DEFAULT_STACK_OVERFLOW_DAYS = 14;
export const DEFAULT_STACK_OVERFLOW_LIMIT = 20;
export const DEFAULT_STACK_OVERFLOW_FALLBACK_TOPICS = ["typescript", "python", "llm", "postgresql"];

export const DEFAULT_NPM_PACKAGES = [
  "openai",
  "@anthropic-ai/sdk",
  "ai",
  "next",
  "react",
  "typescript",
];
export const DEFAULT_NPM_DAYS = 14;
export const DEFAULT_NPM_LIMIT = 20;

export const DEFAULT_YOUTUBE_DAYS = 14;
export const DEFAULT_YOUTUBE_LIMIT = 12;
export const DEFAULT_YOUTUBE_MIN_DURATION_SECONDS = 90;
export const DEFAULT_YOUTUBE_FALLBACK_TOPICS = ["AI engineering", "software architecture", "LLM"];
