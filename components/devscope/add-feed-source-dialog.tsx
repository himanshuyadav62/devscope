"use client";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import type { FeedSource, NewFeedSource } from "@/lib/database.types";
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
  DEFAULT_GITHUB_DAYS,
  DEFAULT_GITHUB_LIMIT,
  DEFAULT_GITHUB_MIN_STARS,
  DEFAULT_GITHUB_RELEASES_DAYS,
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
  DEFAULT_NEW_SOURCE_PROVIDER,
  DEFAULT_NPM_DAYS,
  DEFAULT_NPM_LIMIT,
  DEFAULT_STACK_OVERFLOW_DAYS,
  DEFAULT_STACK_OVERFLOW_LIMIT,
  DEFAULT_STACK_OVERFLOW_MIN_SCORE,
  DEFAULT_STACK_OVERFLOW_SORT,
  DEFAULT_YOUTUBE_DAYS,
  DEFAULT_YOUTUBE_LIMIT,
} from "@/lib/plugin-defaults";
import { FormEvent, useState } from "react";

const providerOptions = ["Hacker News", "GitHub Security", "GitHub Releases", "arXiv", "Hugging Face", "GitHub", "npm", "Stack Overflow", "Dev.to", "YouTube", "RSS", "Custom"] as const;
type GitHubReleaseMode = "trending" | "personal" | "selected";
type FeedSourceConfig = FeedSource["config"];

function parseOptionalNumber(value: FormDataEntryValue | null, fallback: number) {
  if (value === null) return fallback;
  const raw = String(value).trim();
  if (!raw) return fallback;
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : fallback;
}
type GitHubRepositoryOption = {
  fullName: string;
  url: string;
  description: string | null;
  stars: number;
  language: string | null;
  topics: string[];
  source?: "starred" | "saved";
};

export function AddFeedSourceDialog({
  open,
  onOpenChange,
  onAdd,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAdd: (source: NewFeedSource) => Promise<void>;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Add feed source</DialogTitle>
          <DialogDescription>Configure a source for your next feed ingestion run.</DialogDescription>
        </DialogHeader>
        <AddFeedSourceForm onAdd={onAdd} onCancel={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}

export function AddFeedSourceForm({
  onAdd,
  onCancel,
  initialProvider = DEFAULT_NEW_SOURCE_PROVIDER,
  initialName = "",
  initialTopics = [],
  initialConfig,
  initialSource,
  submitLabel = "Add source",
}: {
  onAdd: (source: NewFeedSource) => Promise<void>;
  onCancel?: () => void;
  initialProvider?: FeedSource["provider"];
  initialName?: string;
  initialTopics?: string[];
  initialConfig?: FeedSourceConfig;
  initialSource?: FeedSource;
  submitLabel?: string;
}) {
  const isNewSource = !initialSource;
  const seedConfig = initialSource?.config ?? initialConfig ?? {};
  const resolvedProvider = initialSource?.provider ?? initialProvider;
  const initialReleaseMode = seedConfig.mode === "personal" || seedConfig.mode === "selected" || seedConfig.mode === "trending"
    ? seedConfig.mode
    : "trending";
  const [provider, setProvider] = useState<FeedSource["provider"]>(resolvedProvider);
  const activeConfig: FeedSourceConfig = initialSource
    ? initialSource.config
    : provider === resolvedProvider
      ? (initialConfig ?? {})
      : {};
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [releaseMode, setReleaseMode] = useState<GitHubReleaseMode>(initialReleaseMode);
  const [selectedReleaseRepositories, setSelectedReleaseRepositories] = useState<GitHubRepositoryOption[]>(
    (seedConfig.repositories ?? []).map((fullName) => ({
      fullName,
      url: `https://github.com/${fullName}`,
      description: null,
      stars: 0,
      language: null,
      topics: [],
    })),
  );
  const [releaseRepoQuery, setReleaseRepoQuery] = useState("");
  const [releaseRepoResults, setReleaseRepoResults] = useState<GitHubRepositoryOption[]>([]);
  const [releaseRepoLoading, setReleaseRepoLoading] = useState(false);
  const [releaseRepoError, setReleaseRepoError] = useState<string | null>(null);
  const [personalUsername, setPersonalUsername] = useState(seedConfig.githubUsername ?? "");
  const [personalRepositories, setPersonalRepositories] = useState<GitHubRepositoryOption[]>([]);
  const [personalLoading, setPersonalLoading] = useState(false);

  function addReleaseRepository(repository: GitHubRepositoryOption) {
    setSelectedReleaseRepositories((repositories) =>
      repositories.some((item) => item.fullName === repository.fullName)
        ? repositories
        : [...repositories, repository],
    );
  }

  function removeReleaseRepository(fullName: string) {
    setSelectedReleaseRepositories((repositories) => repositories.filter((repository) => repository.fullName !== fullName));
  }

  async function searchReleaseRepositories() {
    const query = releaseRepoQuery.trim();
    if (query.length < 2) {
      setReleaseRepoError("Type at least 2 characters to search repositories.");
      return;
    }
    setReleaseRepoLoading(true);
    setReleaseRepoError(null);
    try {
      const response = await fetch(`/api/github/repositories?query=${encodeURIComponent(query)}`);
      const payload = (await response.json()) as { repositories?: GitHubRepositoryOption[]; error?: string };
      if (!response.ok) throw new Error(payload.error ?? "Could not search repositories.");
      setReleaseRepoResults(payload.repositories ?? []);
    } catch (error_) {
      setReleaseRepoError(error_ instanceof Error ? error_.message : "Could not search repositories.");
    } finally {
      setReleaseRepoLoading(false);
    }
  }

  async function loadPersonalRepositories(username = personalUsername) {
    setPersonalLoading(true);
    setReleaseRepoError(null);
    try {
      const response = await fetch(`/api/github/starred?username=${encodeURIComponent(username.trim())}`);
      const payload = (await response.json()) as { repositories?: GitHubRepositoryOption[]; error?: string };
      if (!response.ok) throw new Error(payload.error ?? "Could not load repositories.");
      const repositories = payload.repositories ?? [];
      setPersonalRepositories(repositories);
      setSelectedReleaseRepositories(repositories.slice(0, 30));
    } catch (error_) {
      setReleaseRepoError(error_ instanceof Error ? error_.message : "Could not load repositories.");
    } finally {
      setPersonalLoading(false);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    const data = new FormData(event.currentTarget);
    const csv = (name: string) => String(data.get(name) ?? "").split(",").map((item) => item.trim()).filter(Boolean);
    const topics = csv("topics");
    const languages = csv("languages");
    const manualRepositories = csv("repositories");
    const releaseRepositories = Array.from(new Set([
      ...selectedReleaseRepositories.map((repository) => repository.fullName),
      ...manualRepositories,
    ])).slice(0, 30);
    const channels = csv("channels");
    const tags = csv("tags");
    const categories = csv("categories");
    const packages = csv("packages");
    const securityEcosystems = csv("securityEcosystems") as NonNullable<NonNullable<FeedSource["config"]>["securityEcosystems"]>;
    const author = String(data.get("author") ?? "").trim();
    const hubType = String(data.get("hubType") ?? DEFAULT_HUGGING_FACE_HUB_TYPE) as NonNullable<FeedSource["config"]>["hubType"];
    const sort = String(data.get("sort") ?? DEFAULT_HUGGING_FACE_SORT) as NonNullable<FeedSource["config"]>["sort"];
    const hnFeed = String(data.get("hnFeed") ?? DEFAULT_HACKER_NEWS_FEED) as NonNullable<FeedSource["config"]>["hnFeed"];
    const devToFeed = String(data.get("devToFeed") ?? DEFAULT_DEVTO_FEED) as NonNullable<FeedSource["config"]>["devToFeed"];
    const arxivSearchIn = String(data.get("arxivSearchIn") ?? DEFAULT_ARXIV_SEARCH_IN) as NonNullable<FeedSource["config"]>["arxivSearchIn"];
    const arxivSort = String(data.get("arxivSort") ?? DEFAULT_ARXIV_SORT) as NonNullable<FeedSource["config"]>["arxivSort"];
    const minSeverity = String(data.get("minSeverity") ?? DEFAULT_GITHUB_SECURITY_MIN_SEVERITY) as NonNullable<FeedSource["config"]>["minSeverity"];
    const stackOverflowSort = String(data.get("stackOverflowSort") ?? DEFAULT_STACK_OVERFLOW_SORT) as NonNullable<FeedSource["config"]>["stackOverflowSort"];
    const username = String(data.get("username") ?? "").trim();
    const includeDiscussions = data.get("includeDiscussions") === "on";
    const huggingFaceQuery = encodeURIComponent([...topics, ...tags, author].filter(Boolean).join(" "));
    const huggingFaceUrl = hubType === "all"
      ? `https://huggingface.co/search/full-text?q=${huggingFaceQuery}`
      : `https://huggingface.co/${hubType}?search=${huggingFaceQuery}`;
    const hackerNewsUrl = `https://news.ycombinator.com/${hnFeed === "new" ? "newest" : hnFeed === "show" ? "show" : hnFeed === "ask" ? "ask" : hnFeed === "jobs" ? "jobs" : "news"}`;
    const devToQuery = encodeURIComponent([...topics, ...tags, username].filter(Boolean).join(" "));
    const devToUrl = username
      ? `https://dev.to/${username.replace(/^@/, "")}`
      : tags[0]
        ? `https://dev.to/t/${tags[0]}`
        : `https://dev.to/search?q=${devToQuery}`;
    const arxivQuery = encodeURIComponent([...topics, ...categories, author].filter(Boolean).join(" "));
    const arxivUrl = `https://arxiv.org/search/?query=${arxivQuery}&searchtype=all`;

    try {
      await onAdd({
        name: String(data.get("name")).trim(),
        provider,
        url: provider === "GitHub"
          ? `https://github.com/search?q=${encodeURIComponent([...topics, ...languages].join(" "))}&type=repositories`
          : provider === "GitHub Releases"
            ? releaseMode === "selected" && releaseRepositories[0]
              ? `https://github.com/${releaseRepositories[0]}/releases`
              : releaseMode === "personal" && personalUsername.trim()
                ? `https://github.com/${personalUsername.trim().replace(/^@/, "")}?tab=stars`
                : `https://github.com/search?q=${encodeURIComponent([...topics, ...languages, "releases"].join(" "))}&type=repositories`
          : provider === "GitHub Security"
            ? `https://github.com/advisories?query=${encodeURIComponent([`severity:${minSeverity}`, ...securityEcosystems.map((ecosystem) => `ecosystem:${ecosystem}`)].join(" "))}`
          : provider === "YouTube"
            ? `https://www.youtube.com/results?search_query=${encodeURIComponent([...topics, ...channels].join(" "))}`
            : provider === "Hugging Face"
              ? huggingFaceUrl
              : provider === "Hacker News"
                ? hackerNewsUrl
                : provider === "Dev.to"
                  ? devToUrl
                  : provider === "Stack Overflow"
                    ? tags[0] || topics[0]
                      ? `https://stackoverflow.com/questions/tagged/${encodeURIComponent(tags[0] || topics[0])}`
                      : "https://stackoverflow.com/questions"
                  : provider === "arXiv"
                    ? arxivUrl
                    : provider === "npm"
                      ? packages[0]
                        ? `https://www.npmjs.com/package/${packages[0]}`
                        : "https://www.npmjs.com"
                : String(data.get("url")).trim(),
        topics,
        config: provider === "GitHub"
          ? {
              mode: "discover",
              languages,
              days: parseOptionalNumber(data.get("days"), DEFAULT_GITHUB_DAYS),
              minStars: parseOptionalNumber(data.get("minStars"), DEFAULT_GITHUB_MIN_STARS),
              limit: parseOptionalNumber(data.get("limit"), DEFAULT_GITHUB_LIMIT),
            }
          : provider === "GitHub Releases"
            ? {
                mode: releaseMode,
                repositories: releaseMode === "trending" ? [] : releaseRepositories,
                githubUsername: releaseMode === "personal" ? personalUsername.trim().replace(/^@/, "") : undefined,
                languages,
                days: parseOptionalNumber(data.get("days"), DEFAULT_GITHUB_RELEASES_DAYS),
                minStars: parseOptionalNumber(data.get("minStars"), DEFAULT_GITHUB_RELEASES_MIN_STARS),
                includePrereleases: data.get("includePrereleases") === "on",
                limit: parseOptionalNumber(data.get("limit"), DEFAULT_GITHUB_RELEASES_LIMIT),
              }
          : provider === "GitHub Security"
            ? {
                mode: "discover",
                securityEcosystems,
                packages,
                minSeverity,
                minCvss: parseOptionalNumber(data.get("minCvss"), DEFAULT_GITHUB_SECURITY_MIN_CVSS),
                days: parseOptionalNumber(data.get("days"), DEFAULT_GITHUB_SECURITY_DAYS),
                limit: parseOptionalNumber(data.get("limit"), DEFAULT_GITHUB_SECURITY_LIMIT),
              }
          : provider === "YouTube"
            ? {
                mode: "discover",
                channels,
                days: parseOptionalNumber(data.get("days"), DEFAULT_YOUTUBE_DAYS),
                limit: parseOptionalNumber(data.get("limit"), DEFAULT_YOUTUBE_LIMIT),
              }
            : provider === "Hugging Face"
              ? {
                  mode: "discover",
                  hubType,
                  sort,
                  author,
                  tags,
                  limit: parseOptionalNumber(data.get("limit"), DEFAULT_HUGGING_FACE_LIMIT),
                }
              : provider === "Hacker News"
                ? {
                    mode: "discover",
                    hnFeed,
                    minScore: parseOptionalNumber(data.get("minScore"), DEFAULT_HACKER_NEWS_MIN_SCORE),
                    includeDiscussions,
                    limit: parseOptionalNumber(data.get("limit"), DEFAULT_HACKER_NEWS_LIMIT),
                  }
                : provider === "Dev.to"
                  ? {
                      mode: "discover",
                      devToFeed,
                      username: username.replace(/^@/, ""),
                      tags,
                      days: parseOptionalNumber(data.get("days"), DEFAULT_DEVTO_DAYS),
                      minReactions: parseOptionalNumber(data.get("minReactions"), DEFAULT_DEVTO_MIN_REACTIONS),
                      limit: parseOptionalNumber(data.get("limit"), DEFAULT_DEVTO_LIMIT),
                    }
                  : provider === "Stack Overflow"
                    ? {
                        mode: "discover",
                        tags,
                        stackOverflowSort,
                        minScore: parseOptionalNumber(data.get("minScore"), DEFAULT_STACK_OVERFLOW_MIN_SCORE),
                        acceptedOnly: data.get("acceptedOnly") === "on",
                        days: parseOptionalNumber(data.get("days"), DEFAULT_STACK_OVERFLOW_DAYS),
                        limit: parseOptionalNumber(data.get("limit"), DEFAULT_STACK_OVERFLOW_LIMIT),
                      }
                  : provider === "arXiv"
                    ? {
                        mode: "discover",
                        categories,
                        author,
                        arxivSearchIn,
                        arxivSort,
                        days: parseOptionalNumber(data.get("days"), DEFAULT_ARXIV_DAYS),
                        limit: parseOptionalNumber(data.get("limit"), DEFAULT_ARXIV_LIMIT),
                      }
                    : provider === "npm"
                      ? {
                          mode: "selected",
                          packages,
                          includePrereleases: data.get("includePrereleases") === "on",
                          days: parseOptionalNumber(data.get("days"), DEFAULT_NPM_DAYS),
                          limit: parseOptionalNumber(data.get("limit"), DEFAULT_NPM_LIMIT),
                        }
                : {},
      });
      setSaving(false);
    } catch (error_) {
      setError(error_ instanceof Error ? error_.message : "Could not save source.");
      setSaving(false);
    }
  }

  return (
        <form onSubmit={submit} className="mt-6">
          <ToggleGroup
            value={[provider]}
            onValueChange={(value) => {
              const nextProvider = value.at(-1) as FeedSource["provider"] | undefined;
              if (nextProvider) setProvider(nextProvider);
            }}
            spacing={0}
            variant="outline"
            size="sm"
            className="grid w-full grid-cols-3"
          >
            {providerOptions.map((option) => (
              <ToggleGroupItem type="button" key={option} value={option} className="w-full text-xs">
                {option}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
          <label className="mt-5 block text-xs font-semibold" htmlFor="source-name">Name</label>
          <Input id="source-name" name="name" required autoFocus className="mt-2" placeholder="e.g. OpenAI research" defaultValue={initialSource?.name ?? initialName} />
          <label className="mt-4 block text-xs font-semibold" htmlFor="source-url">Source URL</label>
          {provider === "GitHub" ? <p className="mt-2 text-xs leading-5 text-[#737c77]">GitHub Radar searches public repositories using your topics and languages.</p>
            : provider === "GitHub Releases" ? <p className="mt-2 text-xs leading-5 text-[#737c77]">GitHub Releases can discover trending releases, pull from starred/saved repos, or track repos you choose.</p>
            : provider === "GitHub Security" ? <p className="mt-2 text-xs leading-5 text-[#737c77]">Security Advisory Radar tracks GitHub-reviewed vulnerabilities by ecosystem, package, severity, and CVSS score.</p>
            : provider === "YouTube" ? <p className="mt-2 text-xs leading-5 text-[#737c77]">YouTube Scout finds recent videos by topic, selected channels, or both.</p>
              : provider === "Hugging Face" ? <p className="mt-2 text-xs leading-5 text-[#737c77]">Hugging Face Scout tracks public models, datasets, and Spaces from Hub search.</p>
                : provider === "Hacker News" ? <p className="mt-2 text-xs leading-5 text-[#737c77]">Hacker News Scout pulls public HN stories, Show HN, Ask HN, and jobs without an API key.</p>
                  : provider === "Dev.to" ? <p className="mt-2 text-xs leading-5 text-[#737c77]">Dev.to Scout pulls public DEV Community articles by tag, topic, author, or feed mode. Keywords are optional.</p>
                    : provider === "Stack Overflow" ? <p className="mt-2 text-xs leading-5 text-[#737c77]">Stack Overflow Signal finds recent, high-scoring questions for your technologies. Tags and topics are searched separately.</p>
                    : provider === "arXiv" ? <p className="mt-2 text-xs leading-5 text-[#737c77]">arXiv Scout finds recent papers by topic, subject category, author, title, or abstract. Topics are scoped to the selected categories when both are set.</p>
                      : provider === "npm" ? <p className="mt-2 text-xs leading-5 text-[#737c77]">npm Package Releases tracks newly published versions of packages you choose, with no API key required.</p>
                  : <Input id="source-url" name="url" type="url" required className="mt-2" placeholder="https://example.com/feed.xml" defaultValue={initialSource?.url} />}
          <label className="mt-4 block text-xs font-semibold" htmlFor="source-topics">Topics</label>
          <Input id="source-topics" name="topics" className="mt-2" placeholder="AI, LLM, TypeScript, Security" defaultValue={(initialSource?.topics ?? initialTopics).join(", ")} />
          {provider === "GitHub" ? <GitHubFields config={activeConfig} />
            : provider === "GitHub Releases" ? (
              <GitHubReleasesFields
                config={activeConfig}
                mode={releaseMode}
                onModeChange={setReleaseMode}
                selectedRepositories={selectedReleaseRepositories}
                onAddRepository={addReleaseRepository}
                onRemoveRepository={removeReleaseRepository}
                searchQuery={releaseRepoQuery}
                onSearchQueryChange={setReleaseRepoQuery}
                searchResults={releaseRepoResults}
                searchLoading={releaseRepoLoading}
                searchError={releaseRepoError}
                onSearch={searchReleaseRepositories}
                personalUsername={personalUsername}
                onPersonalUsernameChange={setPersonalUsername}
                personalRepositories={personalRepositories}
                personalLoading={personalLoading}
                onLoadPersonalRepositories={loadPersonalRepositories}
              />
            )
            : provider === "GitHub Security" ? <GitHubSecurityFields config={activeConfig} isNewSource={isNewSource} />
            : provider === "YouTube" ? <YouTubeFields config={activeConfig} />
              : provider === "Hugging Face" ? <HuggingFaceFields config={activeConfig} />
                : provider === "Hacker News" ? <HackerNewsFields config={activeConfig} />
                  : provider === "Dev.to" ? <DevToFields config={activeConfig} />
                    : provider === "Stack Overflow" ? <StackOverflowFields config={activeConfig} />
                    : provider === "arXiv" ? <ArxivFields config={activeConfig} isNewSource={isNewSource} />
                      : provider === "npm" ? <NpmFields config={activeConfig} />
                  : null}
          {error ? <p className="mt-3 text-xs text-red-700">{error}</p> : null}
          <DialogFooter className="mt-6">
            {onCancel ? <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button> : null}
            <Button type="submit" disabled={saving}>{saving ? "Saving..." : submitLabel}</Button>
          </DialogFooter>
        </form>
  );
}

function GitHubFields({ config }: { config: FeedSourceConfig }) {
  return (
    <>
      <label className="mt-4 block text-xs font-semibold" htmlFor="source-languages">Languages (optional)</label>
      <Input id="source-languages" name="languages" className="mt-2" placeholder="TypeScript, Python, Rust" defaultValue={config.languages?.join(", ")} />
      <p className="mt-1.5 text-[11px] leading-4 text-[#858d89] dark:text-[#aab4af]">When both topics and languages are set, repositories are matched against both.</p>
      <div className="mt-4 grid grid-cols-3 gap-3">
        <NumberField id="source-days" name="days" label="Created within" min={1} max={365} defaultValue={config.days ?? DEFAULT_GITHUB_DAYS} />
        <NumberField id="source-stars" name="minStars" label="Minimum stars" min={0} defaultValue={config.minStars ?? DEFAULT_GITHUB_MIN_STARS} />
        <NumberField id="source-limit" name="limit" label="Results" min={1} max={30} defaultValue={config.limit ?? DEFAULT_GITHUB_LIMIT} />
      </div>
    </>
  );
}

function GitHubSecurityFields({ config, isNewSource }: { config: FeedSourceConfig; isNewSource: boolean }) {
  const defaultEcosystems = isNewSource
    ? (config.securityEcosystems?.join(", ") || DEFAULT_GITHUB_SECURITY_ECOSYSTEMS.join(", "))
    : (config.securityEcosystems?.join(", ") ?? "");

  return (
    <>
      <label className="mt-4 block text-xs font-semibold" htmlFor="security-ecosystems">Package ecosystems</label>
      <Input id="security-ecosystems" name="securityEcosystems" className="mt-2" defaultValue={defaultEcosystems} placeholder="npm, pip, go, rust, actions" />
      <p className="mt-1.5 text-[11px] leading-4 text-[#858d89] dark:text-[#aab4af]">Supported examples include npm, pip, maven, nuget, composer, go, rust, rubygems, actions, pub, and swift.</p>
      <label className="mt-4 block text-xs font-semibold" htmlFor="security-packages">Affected packages (optional)</label>
      <Input id="security-packages" name="packages" className="mt-2" placeholder="next, react, django, serde" defaultValue={config.packages?.join(", ")} />
      <p className="mt-1.5 text-[11px] leading-4 text-[#858d89] dark:text-[#aab4af]">Leave empty for ecosystem-wide advisories, or enter exact package names separated by commas.</p>
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <SelectField id="security-severity" name="minSeverity" label="Min severity" defaultValue={config.minSeverity ?? DEFAULT_GITHUB_SECURITY_MIN_SEVERITY} options={[["low", "Low"], ["medium", "Medium"], ["high", "High"], ["critical", "Critical"]]} />
        <div>
          <label className="block text-xs font-semibold" htmlFor="security-cvss">Minimum CVSS</label>
          <Input id="security-cvss" name="minCvss" type="number" min={0} max={10} step="0.1" defaultValue={config.minCvss ?? DEFAULT_GITHUB_SECURITY_MIN_CVSS} className="mt-2" />
        </div>
        <NumberField id="security-days" name="days" label="Published within" min={1} max={365} defaultValue={config.days ?? DEFAULT_GITHUB_SECURITY_DAYS} />
        <NumberField id="security-limit" name="limit" label="Results" min={1} max={50} defaultValue={config.limit ?? DEFAULT_GITHUB_SECURITY_LIMIT} />
      </div>
    </>
  );
}

function StackOverflowFields({ config }: { config: FeedSourceConfig }) {
  return (
    <>
      <label className="mt-4 block text-xs font-semibold" htmlFor="stackoverflow-tags">Stack Overflow tags (optional)</label>
      <Input id="stackoverflow-tags" name="tags" className="mt-2" placeholder="typescript, python, llm, next.js, postgresql" defaultValue={config.tags?.join(", ")} />
      <p className="mt-1.5 text-[11px] leading-4 text-[#858d89] dark:text-[#aab4af]">Each tag and topic is searched separately, then results are merged and deduplicated.</p>
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <SelectField id="stackoverflow-sort" name="stackOverflowSort" label="Rank by" defaultValue={config.stackOverflowSort ?? DEFAULT_STACK_OVERFLOW_SORT} options={[["hot", "Hot"], ["votes", "Votes"], ["activity", "Activity"], ["creation", "Newest"]]} />
        <NumberField id="stackoverflow-score" name="minScore" label="Minimum score" min={0} defaultValue={config.minScore ?? DEFAULT_STACK_OVERFLOW_MIN_SCORE} />
        <NumberField id="stackoverflow-days" name="days" label="Created within" min={1} max={365} defaultValue={config.days ?? DEFAULT_STACK_OVERFLOW_DAYS} />
        <NumberField id="stackoverflow-limit" name="limit" label="Results" min={1} max={50} defaultValue={config.limit ?? DEFAULT_STACK_OVERFLOW_LIMIT} />
      </div>
      <label className="mt-4 flex items-center gap-2 text-xs font-semibold" htmlFor="stackoverflow-accepted">
        <input id="stackoverflow-accepted" name="acceptedOnly" type="checkbox" defaultChecked={config.acceptedOnly ?? false} className="size-4 accent-[#1e5f4d]" />
        Only questions with an accepted answer
      </label>
    </>
  );
}

function NpmFields({ config }: { config: FeedSourceConfig }) {
  return (
    <>
      <label className="mt-4 block text-xs font-semibold" htmlFor="npm-packages">Packages</label>
      <Input id="npm-packages" name="packages" required className="mt-2" placeholder="openai, @anthropic-ai/sdk, ai, next, react, typescript" defaultValue={config.packages?.join(", ")} />
      <p className="mt-1.5 text-[11px] leading-4 text-[#858d89] dark:text-[#aab4af]">Use exact npm package names, including scopes such as @supabase/supabase-js.</p>
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
        <NumberField id="npm-days" name="days" label="Published within" min={1} max={365} defaultValue={config.days ?? DEFAULT_NPM_DAYS} />
        <NumberField id="npm-limit" name="limit" label="Results" min={1} max={50} defaultValue={config.limit ?? DEFAULT_NPM_LIMIT} />
        <label className="flex items-end gap-2 pb-2 text-xs font-semibold" htmlFor="npm-prereleases">
          <input id="npm-prereleases" name="includePrereleases" type="checkbox" defaultChecked={config.includePrereleases ?? false} className="size-4 accent-[#1e5f4d]" />
          Prereleases
        </label>
      </div>
    </>
  );
}

function GitHubReleasesFields({
  config,
  mode,
  onModeChange,
  selectedRepositories,
  onAddRepository,
  onRemoveRepository,
  searchQuery,
  onSearchQueryChange,
  searchResults,
  searchLoading,
  searchError,
  onSearch,
  personalUsername,
  onPersonalUsernameChange,
  personalRepositories,
  personalLoading,
  onLoadPersonalRepositories,
}: {
  config: FeedSourceConfig;
  mode: GitHubReleaseMode;
  onModeChange: (mode: GitHubReleaseMode) => void;
  selectedRepositories: GitHubRepositoryOption[];
  onAddRepository: (repository: GitHubRepositoryOption) => void;
  onRemoveRepository: (fullName: string) => void;
  searchQuery: string;
  onSearchQueryChange: (query: string) => void;
  searchResults: GitHubRepositoryOption[];
  searchLoading: boolean;
  searchError: string | null;
  onSearch: () => Promise<void>;
  personalUsername: string;
  onPersonalUsernameChange: (username: string) => void;
  personalRepositories: GitHubRepositoryOption[];
  personalLoading: boolean;
  onLoadPersonalRepositories: () => Promise<void>;
}) {
  return (
    <>
      <div className="mt-4 grid grid-cols-3 gap-2 rounded-2xl border border-[#dce2dd] bg-[#f8faf7] p-1 dark:border-[#2b3530] dark:bg-[#151b18]">
        {[
          ["trending", "Trending"],
          ["personal", "My repos"],
          ["selected", "Choose repos"],
        ].map(([value, label]) => (
          <button
            key={value}
            type="button"
            onClick={() => onModeChange(value as GitHubReleaseMode)}
            className={`rounded-xl px-2 py-2 text-xs font-semibold transition ${
              mode === value
                ? "bg-white text-[#17352c] shadow-sm dark:bg-[#26312c] dark:text-[#edf1ee]"
                : "text-[#66706b] hover:text-[#17352c] dark:text-[#aab4af] dark:hover:text-[#edf1ee]"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {mode === "trending" ? (
        <>
          <label className="mt-4 block text-xs font-semibold" htmlFor="release-languages">Languages (optional)</label>
          <Input id="release-languages" name="languages" className="mt-2" placeholder="TypeScript, Rust, Python" defaultValue={config.languages?.join(", ")} />
          <p className="mt-1.5 text-[11px] leading-4 text-[#858d89]">Use topics above and optional languages to discover active repositories with recent releases.</p>
        </>
      ) : null}

      {mode === "personal" ? (
        <div className="mt-4 rounded-2xl border border-[#dce2dd] p-3 dark:border-[#2b3530]">
          <label className="block text-xs font-semibold" htmlFor="github-username">GitHub username</label>
          <div className="mt-2 flex gap-2">
            <Input
              id="github-username"
              value={personalUsername}
              onChange={(event) => onPersonalUsernameChange(event.target.value)}
              placeholder="e.g. gaearon"
            />
            <Button type="button" variant="outline" onClick={() => void onLoadPersonalRepositories()} disabled={personalLoading}>
              {personalLoading ? "Loading..." : "Load"}
            </Button>
          </div>
          <p className="mt-1.5 text-[11px] leading-4 text-[#858d89]">Loads public starred repos and combines them with repos you saved in Devscope.</p>
          {personalRepositories.length ? (
            <RepositoryPreview
              title={`${personalRepositories.length} repositories selected`}
              repositories={personalRepositories.slice(0, 8)}
              onAddRepository={onAddRepository}
            />
          ) : null}
        </div>
      ) : null}

      {mode === "selected" ? (
        <div className="mt-4 rounded-2xl border border-[#dce2dd] p-3 dark:border-[#2b3530]">
          <label className="block text-xs font-semibold" htmlFor="release-repository-search">Search repositories</label>
          <div className="mt-2 flex gap-2">
            <Input
              id="release-repository-search"
              value={searchQuery}
              onChange={(event) => onSearchQueryChange(event.target.value)}
              placeholder="next.js, supabase, drizzle"
            />
            <Button type="button" variant="outline" onClick={onSearch} disabled={searchLoading}>
              {searchLoading ? "Searching..." : "Search"}
            </Button>
          </div>
          {searchResults.length ? (
            <RepositoryPreview title="Search results" repositories={searchResults} onAddRepository={onAddRepository} />
          ) : null}
          <label className="mt-4 block text-xs font-semibold" htmlFor="source-repositories">Or paste repositories</label>
          <Input id="source-repositories" name="repositories" className="mt-2" placeholder="vercel/next.js, supabase/supabase" />
          <p className="mt-1.5 text-[11px] leading-4 text-[#858d89]">Separate repositories with commas. Use owner/repo or GitHub repository URLs.</p>
        </div>
      ) : null}

      {mode !== "trending" && selectedRepositories.length ? (
        <div className="mt-3 flex flex-wrap gap-2">
          {selectedRepositories.slice(0, 30).map((repository) => (
            <button
              key={repository.fullName}
              type="button"
              onClick={() => onRemoveRepository(repository.fullName)}
              className="rounded-full border border-[#cfd8d2] bg-white px-3 py-1 text-[11px] font-semibold text-[#26463d] dark:border-[#34423c] dark:bg-[#1c2521] dark:text-[#cfe8dc]"
              title="Remove repository"
            >
              {repository.fullName} ×
            </button>
          ))}
        </div>
      ) : null}

      {searchError ? <p className="mt-3 text-xs text-red-700">{searchError}</p> : null}

      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <NumberField id="release-days" name="days" label="Published within" min={1} max={365} defaultValue={config.days ?? DEFAULT_GITHUB_RELEASES_DAYS} />
        <NumberField id="release-stars" name="minStars" label="Minimum stars" min={0} defaultValue={config.minStars ?? DEFAULT_GITHUB_RELEASES_MIN_STARS} />
        <NumberField id="release-limit" name="limit" label="Results" min={1} max={30} defaultValue={config.limit ?? DEFAULT_GITHUB_RELEASES_LIMIT} />
        <label className="flex items-end gap-2 pb-2 text-xs font-semibold" htmlFor="release-prereleases">
          <input id="release-prereleases" name="includePrereleases" type="checkbox" defaultChecked={config.includePrereleases ?? false} className="size-4 accent-[#1e5f4d]" />
          Prereleases
        </label>
      </div>
    </>
  );
}

function RepositoryPreview({
  title,
  repositories,
  onAddRepository,
}: {
  title: string;
  repositories: GitHubRepositoryOption[];
  onAddRepository: (repository: GitHubRepositoryOption) => void;
}) {
  return (
    <div className="mt-3">
      <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#858d89]">{title}</p>
      <div className="mt-2 max-h-48 space-y-2 overflow-y-auto pr-1">
        {repositories.map((repository) => (
          <button
            key={repository.fullName}
            type="button"
            onClick={() => onAddRepository(repository)}
            className="block w-full rounded-xl border border-[#e2e7e3] bg-white p-3 text-left transition hover:border-[#9db8ad] dark:border-[#2b3530] dark:bg-[#1c2521] dark:hover:border-[#557064]"
          >
            <span className="block text-xs font-semibold text-[#17352c] dark:text-[#edf1ee]">{repository.fullName}</span>
            <span className="mt-1 block truncate text-[11px] text-[#66706b] dark:text-[#aab4af]">
              {repository.description || "No description"} · {repository.stars.toLocaleString("en-US")} stars{repository.language ? ` · ${repository.language}` : ""}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

function YouTubeFields({ config }: { config: FeedSourceConfig }) {
  return (
    <>
      <label className="mt-4 block text-xs font-semibold" htmlFor="source-channels">Channels (optional)</label>
      <Input id="source-channels" name="channels" className="mt-2" placeholder="@AndrejKarpathy, @Fireship, @TwoMinutePapers, UC channel ID" defaultValue={config.channels?.join(", ")} />
      <p className="mt-1.5 text-[11px] leading-4 text-[#858d89]">Separate channels with commas using @handles, channel URLs, or UC channel IDs. Short clips under 90s are filtered out.</p>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <NumberField id="youtube-days" name="days" label="Published within" min={1} max={90} defaultValue={config.days ?? DEFAULT_YOUTUBE_DAYS} />
        <NumberField id="youtube-limit" name="limit" label="Results" min={1} max={30} defaultValue={config.limit ?? DEFAULT_YOUTUBE_LIMIT} />
      </div>
    </>
  );
}

function HuggingFaceFields({ config }: { config: FeedSourceConfig }) {
  return (
    <>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <SelectField id="hf-type" name="hubType" label="Hub type" defaultValue={config.hubType ?? DEFAULT_HUGGING_FACE_HUB_TYPE} options={[["models", "Models"], ["datasets", "Datasets"], ["spaces", "Spaces"], ["all", "All"]]} />
        <SelectField id="hf-sort" name="sort" label="Sort" defaultValue={config.sort ?? DEFAULT_HUGGING_FACE_SORT} options={[["trendingScore", "Trending"], ["downloads", "Downloads"], ["likes", "Likes"], ["lastModified", "Recently updated"]]} />
      </div>
      <label className="mt-4 block text-xs font-semibold" htmlFor="hf-tags">Tags (optional)</label>
      <Input id="hf-tags" name="tags" className="mt-2" placeholder="text-generation, image-text-to-text, agents, pytorch" defaultValue={config.tags?.join(", ")} />
      <label className="mt-4 block text-xs font-semibold" htmlFor="hf-author">Author or org (optional)</label>
      <Input id="hf-author" name="author" className="mt-2" placeholder="openai, anthropic, Qwen, deepseek-ai, google" defaultValue={config.author} />
      <div className="mt-4 grid grid-cols-2 gap-3">
        <NumberField id="hf-limit" name="limit" label="Results" min={1} max={30} defaultValue={config.limit ?? DEFAULT_HUGGING_FACE_LIMIT} />
      </div>
    </>
  );
}

function HackerNewsFields({ config }: { config: FeedSourceConfig }) {
  return (
    <>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <SelectField id="hn-feed" name="hnFeed" label="Feed" defaultValue={config.hnFeed ?? DEFAULT_HACKER_NEWS_FEED} options={[["top", "Top"], ["best", "Best"], ["new", "New"], ["show", "Show HN"], ["ask", "Ask HN"], ["jobs", "Jobs"]]} />
        <NumberField id="hn-score" name="minScore" label="Minimum score" min={0} defaultValue={config.minScore ?? DEFAULT_HACKER_NEWS_MIN_SCORE} />
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <NumberField id="hn-limit" name="limit" label="Results" min={1} max={30} defaultValue={config.limit ?? DEFAULT_HACKER_NEWS_LIMIT} />
        <label className="flex items-end gap-2 pb-2 text-xs font-semibold" htmlFor="hn-discussions">
          <input id="hn-discussions" name="includeDiscussions" type="checkbox" defaultChecked={config.includeDiscussions ?? DEFAULT_HACKER_NEWS_INCLUDE_DISCUSSIONS} className="size-4 accent-[#1e5f4d]" />
          Include discussion posts
        </label>
      </div>
    </>
  );
}

function DevToFields({ config }: { config: FeedSourceConfig }) {
  return (
    <>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <SelectField id="devto-feed" name="devToFeed" label="Feed" defaultValue={config.devToFeed ?? DEFAULT_DEVTO_FEED} options={[["top", "Top"], ["fresh", "Fresh"], ["rising", "Rising"], ["latest", "Latest"], ["all", "All"]]} />
        <NumberField id="devto-reactions" name="minReactions" label="Min reactions" min={0} defaultValue={config.minReactions ?? DEFAULT_DEVTO_MIN_REACTIONS} />
      </div>
      <label className="mt-4 block text-xs font-semibold" htmlFor="devto-tags">Tags (optional)</label>
      <Input id="devto-tags" name="tags" className="mt-2" placeholder="ai, programming, webdev, opensource" defaultValue={config.tags?.join(", ")} />
      <p className="mt-1.5 text-[11px] leading-4 text-[#858d89]">Use DEV tag names without #. Topics above also help filter and rank articles.</p>
      <label className="mt-4 block text-xs font-semibold" htmlFor="devto-username">Author or organization (optional)</label>
      <Input id="devto-username" name="username" className="mt-2" placeholder="ben, devteam, forem" defaultValue={config.username} />
      <div className="mt-4 grid grid-cols-2 gap-3">
        <NumberField id="devto-days" name="days" label="Published within" min={1} max={365} defaultValue={config.days ?? DEFAULT_DEVTO_DAYS} />
        <NumberField id="devto-limit" name="limit" label="Results" min={1} max={30} defaultValue={config.limit ?? DEFAULT_DEVTO_LIMIT} />
      </div>
    </>
  );
}

function ArxivFields({ config, isNewSource }: { config: FeedSourceConfig; isNewSource: boolean }) {
  const defaultCategories = isNewSource
    ? (config.categories?.join(", ") || DEFAULT_ARXIV_CATEGORIES.join(", "))
    : (config.categories?.join(", ") ?? "");

  return (
    <>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <SelectField id="arxiv-search-in" name="arxivSearchIn" label="Search in" defaultValue={config.arxivSearchIn ?? DEFAULT_ARXIV_SEARCH_IN} options={[["abstract", "Abstract"], ["title", "Title"], ["all", "All fields"]]} />
        <SelectField id="arxiv-sort" name="arxivSort" label="Sort" defaultValue={config.arxivSort ?? DEFAULT_ARXIV_SORT} options={[["submittedDate", "Newest"], ["lastUpdatedDate", "Recently updated"], ["relevance", "Relevance"]]} />
      </div>
      <label className="mt-4 block text-xs font-semibold" htmlFor="arxiv-categories">Categories (optional)</label>
      <Input id="arxiv-categories" name="categories" className="mt-2" placeholder="cs.AI, cs.LG, cs.CL, cs.SE, cs.CR" defaultValue={defaultCategories} />
      <p className="mt-1.5 text-[11px] leading-4 text-[#858d89]">Use arXiv category codes. Good dev and AI defaults: cs.AI, cs.LG, cs.CL, cs.SE, cs.CR, cs.DC, cs.DB, cs.CV.</p>
      <label className="mt-4 block text-xs font-semibold" htmlFor="arxiv-author">Author (optional)</label>
      <Input id="arxiv-author" name="author" className="mt-2" placeholder="Yoshua Bengio, Leslie Lamport" defaultValue={config.author} />
      <div className="mt-4 grid grid-cols-2 gap-3">
        <NumberField id="arxiv-days" name="days" label="Submitted within" min={1} max={365} defaultValue={config.days ?? DEFAULT_ARXIV_DAYS} />
        <NumberField id="arxiv-limit" name="limit" label="Results" min={1} max={30} defaultValue={config.limit ?? DEFAULT_ARXIV_LIMIT} />
      </div>
    </>
  );
}

function NumberField({ id, name, label, min, max, defaultValue }: { id: string; name: string; label: string; min: number; max?: number; defaultValue: number }) {
  return (
    <div>
      <label className="block text-xs font-semibold" htmlFor={id}>{label}</label>
      <Input id={id} name={name} type="number" min={min} max={max} defaultValue={defaultValue} className="mt-2" />
    </div>
  );
}

function SelectField({ id, name, label, options, defaultValue }: { id: string; name: string; label: string; options: Array<[string, string]>; defaultValue?: string }) {
  return (
    <div>
      <label className="block text-xs font-semibold" htmlFor={id}>{label}</label>
      <select id={id} name={name} defaultValue={defaultValue} className="mt-2 h-10 w-full border border-input bg-transparent px-3 text-sm text-foreground shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 dark:border-[#2b3530] dark:bg-[#151b18] dark:text-[#edf1ee]">
        {options.map(([value, text]) => <option key={value} value={value}>{text}</option>)}
      </select>
    </div>
  );
}
