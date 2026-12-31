import type { FeedSource } from "@/lib/database.types";
import {
  DEFAULT_ARXIV_CATEGORIES,
  DEFAULT_ARXIV_DAYS,
  DEFAULT_ARXIV_LIMIT,
  DEFAULT_ARXIV_SEARCH_IN,
  DEFAULT_ARXIV_SORT,
  DEFAULT_DEVTO_DAYS,
  DEFAULT_DEVTO_FEED,
  DEFAULT_DEVTO_LIMIT,
  DEFAULT_DEVTO_MIN_REACTIONS,
  DEFAULT_DEVTO_TAGS,
  DEFAULT_GITHUB_DAYS,
  DEFAULT_GITHUB_FALLBACK_TOPICS,
  DEFAULT_GITHUB_LANGUAGES,
  DEFAULT_GITHUB_LIMIT,
  DEFAULT_GITHUB_MIN_STARS,
  DEFAULT_GITHUB_RELEASES_DAYS,
  DEFAULT_GITHUB_RELEASES_LANGUAGES,
  DEFAULT_GITHUB_RELEASES_LIMIT,
  DEFAULT_GITHUB_RELEASES_MIN_STARS,
  DEFAULT_GITHUB_SECURITY_DAYS,
  DEFAULT_GITHUB_SECURITY_ECOSYSTEMS,
  DEFAULT_GITHUB_SECURITY_LIMIT,
  DEFAULT_GITHUB_SECURITY_MIN_CVSS,
  DEFAULT_GITHUB_SECURITY_MIN_SEVERITY,
  DEFAULT_HACKER_NEWS_FEED,
  DEFAULT_HACKER_NEWS_INCLUDE_DISCUSSIONS,
  DEFAULT_HACKER_NEWS_LIMIT,
  DEFAULT_HACKER_NEWS_MIN_SCORE,
  DEFAULT_HUGGING_FACE_HUB_TYPE,
  DEFAULT_HUGGING_FACE_LIMIT,
  DEFAULT_HUGGING_FACE_SORT,
  DEFAULT_HUGGING_FACE_TAGS,
  DEFAULT_NPM_DAYS,
  DEFAULT_NPM_LIMIT,
  DEFAULT_NPM_PACKAGES,
  DEFAULT_STACK_OVERFLOW_DAYS,
  DEFAULT_STACK_OVERFLOW_FALLBACK_TOPICS,
  DEFAULT_STACK_OVERFLOW_LIMIT,
  DEFAULT_STACK_OVERFLOW_MIN_SCORE,
  DEFAULT_STACK_OVERFLOW_SORT,
  DEFAULT_YOUTUBE_DAYS,
  DEFAULT_YOUTUBE_FALLBACK_TOPICS,
  DEFAULT_YOUTUBE_LIMIT,
} from "@/lib/plugin-defaults";
import { matchesTopicTerm } from "@/lib/providers/matching";

export type PluginRecommendation = {
  provider: FeedSource["provider"];
  name: string;
  description: string;
  reason: string;
  suggestedTopics: string[];
  suggestedConfig: FeedSource["config"];
  category: string;
  access: string;
  isInstalled: boolean;
};

type RecommendationDefinition = Omit<
  PluginRecommendation,
  "reason" | "suggestedTopics" | "isInstalled"
> & {
  baseScore: number;
  fallbackTopics?: string[];
  interestTerms: string[];
};

const recommendationCatalog: RecommendationDefinition[] = [
  {
    provider: "Hacker News",
    name: "Hacker News highlights",
    description: "Bring high-signal software, AI, and technology launches, discussions, and developer news into your feed.",
    category: "Industry signal",
    access: "No key",
    baseScore: 145,
    suggestedConfig: {
      mode: "discover",
      hnFeed: DEFAULT_HACKER_NEWS_FEED,
      minScore: DEFAULT_HACKER_NEWS_MIN_SCORE,
      includeDiscussions: DEFAULT_HACKER_NEWS_INCLUDE_DISCUSSIONS,
      limit: DEFAULT_HACKER_NEWS_LIMIT,
    },
    interestTerms: [
      "ai", "artificial intelligence", "llm", "agents", "startup", "technology",
      "programming", "developer", "software", "systems", "security", "database",
      "cloud", "open source",
    ],
  },
  {
    provider: "GitHub Security",
    name: "Security advisory radar",
    description: "Monitor reviewed vulnerabilities by package ecosystem, severity, CVSS score, and affected package.",
    category: "Risk & maintenance",
    access: "No new key",
    baseScore: 140,
    suggestedConfig: {
      mode: "discover",
      securityEcosystems: DEFAULT_GITHUB_SECURITY_ECOSYSTEMS,
      minSeverity: DEFAULT_GITHUB_SECURITY_MIN_SEVERITY,
      minCvss: DEFAULT_GITHUB_SECURITY_MIN_CVSS,
      days: DEFAULT_GITHUB_SECURITY_DAYS,
      limit: DEFAULT_GITHUB_SECURITY_LIMIT,
    },
    interestTerms: [
      "security", "application security", "appsec", "cve", "npm", "javascript",
      "typescript", "python", "java", "go", "rust", "ruby", "php", ".net",
      "devops", "cloud",
    ],
  },
  {
    provider: "GitHub Releases",
    name: "Trending GitHub releases",
    description: "Discover noteworthy releases from active open-source repositories across software and AI.",
    category: "Dependencies",
    access: "Optional GitHub key",
    baseScore: 128,
    suggestedConfig: {
      mode: "trending",
      languages: DEFAULT_GITHUB_RELEASES_LANGUAGES,
      days: DEFAULT_GITHUB_RELEASES_DAYS,
      minStars: DEFAULT_GITHUB_RELEASES_MIN_STARS,
      includePrereleases: false,
      limit: DEFAULT_GITHUB_RELEASES_LIMIT,
    },
    interestTerms: [
      "open source", "github", "software", "developer", "ai", "llm",
      "typescript", "javascript", "python", "rust", "golang", "go",
      "react", "next.js", "devops",
    ],
  },
  {
    provider: "arXiv",
    name: "AI & CS research papers",
    description: "Follow recent papers in AI, machine learning, NLP, software engineering, and security.",
    category: "Research",
    access: "No key",
    baseScore: 122,
    suggestedConfig: {
      mode: "discover",
      categories: DEFAULT_ARXIV_CATEGORIES,
      arxivSearchIn: DEFAULT_ARXIV_SEARCH_IN,
      arxivSort: DEFAULT_ARXIV_SORT,
      days: DEFAULT_ARXIV_DAYS,
      limit: DEFAULT_ARXIV_LIMIT,
    },
    interestTerms: [
      "research", "paper", "ai", "artificial intelligence", "machine learning",
      "ml", "llm", "agents", "rag", "inference", "reasoning", "evals", "nlp",
      "computer vision", "security", "distributed systems", "database", "compiler",
    ],
  },
  {
    provider: "Hugging Face",
    name: "Hugging Face trending models",
    description: "Track notable open-weight models, datasets, and Spaces from the public Hugging Face Hub.",
    category: "AI ecosystem",
    access: "Optional key",
    baseScore: 118,
    suggestedConfig: {
      mode: "discover",
      hubType: DEFAULT_HUGGING_FACE_HUB_TYPE,
      sort: DEFAULT_HUGGING_FACE_SORT,
      tags: DEFAULT_HUGGING_FACE_TAGS,
      limit: DEFAULT_HUGGING_FACE_LIMIT,
    },
    interestTerms: [
      "ai", "artificial intelligence", "machine learning", "ml", "llm", "agents",
      "open weights", "inference", "nlp", "computer vision", "data science",
      "transformers", "pytorch", "cuda", "vllm",
    ],
  },
  {
    provider: "GitHub",
    name: "GitHub repository radar",
    description: "Discover breakout open-source repositories by topic, language, recency, and star velocity.",
    category: "Open source",
    access: "Optional GitHub key",
    baseScore: 112,
    fallbackTopics: DEFAULT_GITHUB_FALLBACK_TOPICS,
    suggestedConfig: {
      mode: "discover",
      languages: DEFAULT_GITHUB_LANGUAGES,
      days: DEFAULT_GITHUB_DAYS,
      minStars: DEFAULT_GITHUB_MIN_STARS,
      limit: DEFAULT_GITHUB_LIMIT,
    },
    interestTerms: [
      "open source", "github", "programming", "developer", "software", "ai",
      "llm", "agents", "mcp", "typescript", "javascript", "python", "rust",
      "golang", "go", "systems",
    ],
  },
  {
    provider: "npm",
    name: "npm package release watch",
    description: "Track new versions of the JavaScript, TypeScript, and AI SDK packages your projects depend on.",
    category: "Dependencies",
    access: "No key",
    baseScore: 106,
    suggestedConfig: {
      mode: "selected",
      packages: DEFAULT_NPM_PACKAGES,
      includePrereleases: false,
      days: DEFAULT_NPM_DAYS,
      limit: DEFAULT_NPM_LIMIT,
    },
    interestTerms: [
      "npm", "node", "node.js", "javascript", "typescript", "react", "next.js",
      "vue", "angular", "svelte", "frontend", "web", "ai",
    ],
  },
  {
    provider: "Stack Overflow",
    name: "Stack Overflow signal",
    description: "Follow recent, high-scoring engineering questions for your stack while filtering out low-signal posts.",
    category: "Problem solving",
    access: "No key",
    baseScore: 96,
    fallbackTopics: DEFAULT_STACK_OVERFLOW_FALLBACK_TOPICS,
    suggestedConfig: {
      mode: "discover",
      stackOverflowSort: DEFAULT_STACK_OVERFLOW_SORT,
      minScore: DEFAULT_STACK_OVERFLOW_MIN_SCORE,
      acceptedOnly: false,
      days: DEFAULT_STACK_OVERFLOW_DAYS,
      limit: DEFAULT_STACK_OVERFLOW_LIMIT,
    },
    interestTerms: [
      "programming", "developer", "software", "javascript", "typescript",
      "python", "java", "go", "rust", "react", "next.js", "database",
      "postgresql", "security", "devops", "cloud", "kubernetes", "llm", "pytorch",
    ],
  },
  {
    provider: "Dev.to",
    name: "DEV Community picks",
    description: "Follow vetted tutorials and engineering write-ups with reaction and tag filtering.",
    category: "Learning",
    access: "No key",
    baseScore: 86,
    suggestedConfig: {
      mode: "discover",
      devToFeed: DEFAULT_DEVTO_FEED,
      minReactions: DEFAULT_DEVTO_MIN_REACTIONS,
      tags: DEFAULT_DEVTO_TAGS,
      days: DEFAULT_DEVTO_DAYS,
      limit: DEFAULT_DEVTO_LIMIT,
    },
    interestTerms: [
      "web", "javascript", "typescript", "react", "next.js", "css", "frontend",
      "backend", "devops", "programming", "architecture", "ai", "open source",
    ],
  },
  {
    provider: "YouTube",
    name: "YouTube tech & AI videos",
    description: "Find full-length technical talks and walkthroughs by topic or from channels you choose.",
    category: "Learning",
    access: "YouTube key",
    baseScore: 76,
    fallbackTopics: DEFAULT_YOUTUBE_FALLBACK_TOPICS,
    suggestedConfig: {
      mode: "discover",
      days: DEFAULT_YOUTUBE_DAYS,
      limit: DEFAULT_YOUTUBE_LIMIT,
    },
    interestTerms: [
      "tutorial", "video", "programming", "developer", "software", "architecture",
      "ai", "llm", "agents", "web", "cloud", "security", "systems",
    ],
  },
];

function normalized(value: string) {
  return value.toLocaleLowerCase().trim();
}

function matchingTopics(topics: string[], interestTerms: string[]) {
  return topics.filter((topic) =>
    interestTerms.some((term) => matchesTopicTerm(topic, term) || matchesTopicTerm(term, topic)),
  );
}

export function getPluginRecommendations({
  topics,
  sources,
  limit = recommendationCatalog.length,
  includeInstalled = false,
}: {
  topics: string[];
  sources: FeedSource[];
  limit?: number;
  includeInstalled?: boolean;
}): PluginRecommendation[] {
  const installedProviders = new Set(sources.map((source) => source.provider));
  const uniqueTopics = Array.from(
    new Map(topics.filter(Boolean).map((topic) => [normalized(topic), topic.trim()])).values(),
  );

  return recommendationCatalog
    .filter((recommendation) => includeInstalled || !installedProviders.has(recommendation.provider))
    .map((recommendation) => {
      const matches = matchingTopics(uniqueTopics, recommendation.interestTerms).slice(0, 4);
      const suggestedTopics = matches.length ? matches : recommendation.fallbackTopics ?? [];
      return {
        recommendation,
        matches,
        score: recommendation.baseScore + matches.length * 24,
        suggestedTopics,
      };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ recommendation, matches, suggestedTopics }) => ({
      provider: recommendation.provider,
      name: recommendation.name,
      description: recommendation.description,
      category: recommendation.category,
      access: recommendation.access,
      isInstalled: installedProviders.has(recommendation.provider),
      reason: matches.length
        ? `Fits your interest${matches.length === 1 ? "" : "s"} in ${matches.join(", ")}.`
        : "A high-signal addition for software, tech, and AI coverage.",
      suggestedTopics,
      suggestedConfig: recommendation.suggestedConfig,
    }));
}
