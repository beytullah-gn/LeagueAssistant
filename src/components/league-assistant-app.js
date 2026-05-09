"use client";

import {
  startTransition,
  useDeferredValue,
  useEffect,
  useEffectEvent,
  useState,
} from "react";
import ChampionAvatar from "@/components/champion-avatar";
import ChampionCombobox from "@/components/champion-combobox";
import GamePlanPanel from "@/components/game-plan-panel";
import RecommendationCard from "@/components/recommendation-card";

const STORAGE_KEY = "leagueassistant:draft";
const ROLES = ["top", "jungle", "mid", "adc", "support"];
const SLOT_ROLES = ["top", "jungle", "mid", "adc", "support"];

function createSlots() {
  return Array.from({ length: 5 }, () => "");
}

function normalizeSlots(values) {
  const slots = createSlots();

  if (!Array.isArray(values)) {
    return slots;
  }

  return slots.map((_, index) => values[index] || "");
}

function countFilled(values) {
  return values.filter(Boolean).length;
}

function roleLabel(role) {
  return role === "adc"
    ? "ADC"
    : String(role || "")
        .charAt(0)
        .toUpperCase() + String(role || "").slice(1);
}

function roleIndex(role) {
  return SLOT_ROLES.indexOf(role);
}

function hydrateAlliedPicks(session, fallbackRole) {
  const slots = normalizeSlots(session?.alliedPicks);
  const candidateChampionSlug = session?.candidateChampionSlug || "";
  const currentRoleIndex = roleIndex(session?.role || fallbackRole);

  if (candidateChampionSlug && currentRoleIndex >= 0 && !slots[currentRoleIndex]) {
    slots[currentRoleIndex] = candidateChampionSlug;
  }

  return slots;
}

function updateSlot(values, index, nextValue) {
  return values.map((entry, entryIndex) =>
    entryIndex === index ? nextValue : entry
  );
}

function getCandidateChampionSlug(alliedPicks, role) {
  const index = roleIndex(role);
  return index >= 0 ? alliedPicks[index] || "" : "";
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function buildRolePayload(values, excludedRole = null) {
  return SLOT_ROLES.reduce((payload, slotRole, index) => {
    const value = values[index];

    if (!value || slotRole === excludedRole) {
      return payload;
    }

    payload[slotRole] = value;
    return payload;
  }, {});
}

function buildPickPayload({
  role,
  alliedPicks,
  enemyPicks,
  alliedBans,
  enemyBans,
}) {
  const currentRoleIndex = roleIndex(role);

  return {
    role,
    alliedPicks: buildRolePayload(
      alliedPicks,
      currentRoleIndex >= 0 ? SLOT_ROLES[currentRoleIndex] : null
    ),
    enemyPicks: buildRolePayload(enemyPicks),
    alliedBans: alliedBans.filter(Boolean),
    enemyBans: enemyBans.filter(Boolean),
    candidateChampionSlug:
      currentRoleIndex >= 0 ? alliedPicks[currentRoleIndex] || "" : "",
  };
}

function buildGamePayload({
  role,
  alliedPicks,
  enemyPicks,
  alliedBans,
  enemyBans,
  lockedChampionSlug,
}) {
  const currentRoleIndex = roleIndex(role);
  const resolvedAlliedPicks = alliedPicks.map((entry, index) =>
    index === currentRoleIndex ? lockedChampionSlug || entry : entry
  );

  return {
    role,
    alliedPicks: buildRolePayload(resolvedAlliedPicks),
    enemyPicks: buildRolePayload(enemyPicks),
    alliedBans: alliedBans.filter(Boolean),
    enemyBans: enemyBans.filter(Boolean),
    championSlug: lockedChampionSlug,
  };
}

function uniqueFilled(values) {
  return [...new Set(values.filter(Boolean))];
}

function buildClientCandidateAnalysis({
  candidateChampion,
  role,
  topRecommendation,
  boardSummary,
  laneOpponent,
}) {
  if (!candidateChampion) {
    return null;
  }

  const roleMatch = candidateChampion.roles?.includes(role);
  const needsPhysical = (boardSummary?.needs || []).some((entry) =>
    entry.toLowerCase().includes("physical")
  );
  const roughScore = clamp(
    Math.round(
      44 +
        (roleMatch ? 16 : -14) +
        Number(candidateChampion.waveclearTier || 0) * 2 +
        Number(candidateChampion.objectiveTier || 0) * 2 +
        Number(candidateChampion.engageTier || 0) +
        Number(candidateChampion.utilityTier || 0) +
        Number(candidateChampion.mobilityTier || 0) +
        (needsPhysical && candidateChampion.damageProfile === "physical" ? 5 : 0)
    ),
    24,
    92
  );
  const topScore = topRecommendation?.score || roughScore;
  const scoreGap = Math.max(0, topScore - roughScore);
  const fitLabel = !roleMatch
    ? "Off-role"
    : scoreGap <= 6
      ? "Strong fit"
      : scoreGap <= 16
        ? "Playable"
        : "Risky";
  const summary = !roleMatch
    ? "This champion is not tagged as a standard option for the selected role."
    : scoreGap <= 6
      ? "Your current idea is close to the best available line for this draft."
      : scoreGap <= 16
        ? "This can work, but the board still has cleaner alternatives."
        : "The board currently points toward safer or stronger alternatives.";

  return {
    slug: candidateChampion.slug,
    name: candidateChampion.name,
    title: candidateChampion.title,
    portraitUrl: candidateChampion.portraitUrl,
    fitLabel,
    score: roughScore,
    confidence: clamp(62 - scoreGap, 26, 78),
    deltaFromTop: scoreGap,
    topReference: topRecommendation
      ? {
          slug: topRecommendation.slug,
          name: topRecommendation.name,
          score: topRecommendation.score,
        }
      : null,
    summary,
    matchupSummary: laneOpponent
      ? `${candidateChampion.name} will likely be judged into ${laneOpponent.name} on the current lane read.`
      : "",
    reasons: [
      candidateChampion.identitySummary || candidateChampion.shortBio,
      candidateChampion.strengths?.[0],
      boardSummary?.needs?.[0] ? `Board pressure: ${boardSummary.needs[0]}` : "",
    ].filter(Boolean),
    caution:
      candidateChampion.weaknesses?.[0] ||
      "Live authored candidate analysis becomes richer after the backend reloads.",
    riskNotes: candidateChampion.weaknesses?.slice(0, 2) || [],
  };
}

function createFallbackRecommendation({
  champion,
  role,
  boardSummary,
  laneOpponent,
  score,
  topScore,
}) {
  const needs = (boardSummary?.needs || []).map((entry) => entry.toLowerCase());
  const needsFrontline = needs.some((entry) => entry.includes("frontline"));
  const needsPhysical = needs.some((entry) => entry.includes("physical"));
  const deltaFromTop = Math.max(0, topScore - score);

  return {
    slug: champion.slug,
    name: champion.name,
    title: champion.title,
    portraitUrl: champion.portraitUrl,
    roles: champion.roles || [],
    archetypes: champion.archetypes || [],
    damageProfile: champion.damageProfile || champion.attackType || "mixed",
    powerCurve: champion.powerCurve || "balanced",
    mobilityTier: Number(champion.mobilityTier || 0),
    durabilityTier: Number(champion.durabilityTier || 0),
    crowdControlTier: Number(champion.crowdControlTier || 0),
    engageTier: Number(champion.engageTier || 0),
    utilityTier: Number(champion.utilityTier || 0),
    objectiveTier: Number(champion.objectiveTier || 0),
    score,
    blindScore: clamp(Math.round(score * 0.42), 20, 95),
    confidence: clamp(78 - deltaFromTop, 34, 79),
    futureRisk: deltaFromTop <= 6 ? "stable" : deltaFromTop <= 14 ? "medium" : "high",
    treeScore: score,
    priorityTier: deltaFromTop <= 4 ? "S" : deltaFromTop <= 10 ? "A" : "B",
    riskLevel: deltaFromTop <= 8 ? "low" : deltaFromTop <= 15 ? "medium" : "high",
    identitySummary:
      champion.identitySummary ||
      champion.shortBio ||
      `${champion.name} remains a playable ${roleLabel(role)} option for the current board.`,
    matchupSummary: laneOpponent
      ? `${champion.name} is being judged into ${laneOpponent.name} on the current lane read.`
      : "Lane read is still light, so this fallback is leaning on role fit and board shape.",
    reasons: [
      champion.strengths?.[0] || `${champion.name} fits the selected role cleanly.`,
      needsFrontline && Number(champion.durabilityTier || 0) >= 3
        ? `${champion.name} helps stabilize the frontline need on this board.`
        : boardSummary?.needs?.[0] || "This pick keeps the draft flexible while more slots are unknown.",
      needsPhysical && champion.damageProfile === "physical"
        ? "Adds the physical damage profile the board is currently missing."
        : champion.strengths?.[1] || "Can scale with clearer draft information as more champions are locked.",
    ].filter(Boolean),
    riskNotes: [
      champion.weaknesses?.[0] || "This is a lightweight client fallback, not the full draft engine output.",
      laneOpponent ? `Lane details versus ${laneOpponent.name} may sharpen after more picks lock in.` : "More locked picks will improve the draft read.",
    ].filter(Boolean),
    caution:
      champion.weaknesses?.[0] ||
      "Fallback scoring is active because the backend did not return ranked recommendations for this state.",
    expectedEnemyAnswers: [],
    bestFollowUp: null,
  };
}

function buildFallbackRecommendations({
  champions,
  role,
  blockedChampionSlugs,
  boardSummary,
  laneOpponent,
}) {
  const needs = (boardSummary?.needs || []).map((entry) => entry.toLowerCase());
  const needsFrontline = needs.some((entry) => entry.includes("frontline"));
  const needsPhysical = needs.some((entry) => entry.includes("physical"));

  const scoredChampions = champions
    .filter(
      (champion) =>
        champion?.slug &&
        Array.isArray(champion.roles) &&
        champion.roles.includes(role) &&
        !blockedChampionSlugs.has(champion.slug)
    )
    .map((champion) => {
      const score = clamp(
        Math.round(
          46 +
            Number(champion.waveclearTier || 0) * 3 +
            Number(champion.objectiveTier || 0) * 3 +
            Number(champion.utilityTier || 0) * 2 +
            Number(champion.mobilityTier || 0) * 2 +
            Number(champion.engageTier || 0) * 2 +
            Number(champion.crowdControlTier || 0) * 2 +
            Number(champion.durabilityTier || 0) * 2 +
            (needsFrontline ? Number(champion.durabilityTier || 0) * 2 : 0) +
            (needsPhysical && champion.damageProfile === "physical" ? 8 : 0)
        ),
        25,
        98
      );

      return { champion, score };
    })
    .sort((left, right) => right.score - left.score);

  const topScore = scoredChampions[0]?.score || 0;

  return scoredChampions.slice(0, 5).map(({ champion, score }) =>
    createFallbackRecommendation({
      champion,
      role,
      boardSummary,
      laneOpponent,
      score,
      topScore,
    })
  );
}

async function postJson(url, body, signal) {
  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
    signal,
  });

  const payload = await response.json();

  if (!response.ok) {
    throw new Error(
      payload?.details || payload?.error || "Unexpected request failure."
    );
  }

  return payload;
}

function SectionHeading({ eyebrow, title, body, aside }) {
  return (
    <div className="flex flex-col gap-3 border-b border-white/8 pb-4 lg:flex-row lg:items-end lg:justify-between">
      <div className="min-w-0">
        <p className="text-[10px] font-medium uppercase tracking-[0.22em] text-[var(--ink-muted)]">
          {eyebrow}
        </p>
        <h2 className="mt-1 text-[1.1rem] font-medium text-[var(--ink-strong)] sm:text-[1.25rem]">
          {title}
        </h2>
        {body ? (
          <p className="mt-2 max-w-3xl text-[12px] leading-5 text-[var(--ink-muted)]">
            {body}
          </p>
        ) : null}
      </div>
      {aside ? <div className="shrink-0">{aside}</div> : null}
    </div>
  );
}

function RoleSelector({ role, onChange }) {
  return (
    <div className="flex flex-wrap gap-2">
      {ROLES.map((entry) => (
        <button
          key={entry}
          type="button"
          onClick={() => onChange(entry)}
          className={`inline-flex min-h-10 items-center justify-center px-3 text-[12px] font-medium transition ${
            role === entry
              ? "bg-[var(--gold-strong)] text-[var(--surface-ink)]"
              : "border border-white/10 bg-white/5 text-[var(--ink-strong)] hover:bg-white/10"
          }`}
        >
          {roleLabel(entry)}
        </button>
      ))}
    </div>
  );
}

function DraftColumn({
  title,
  note,
  values,
  onChange,
  champions,
  getExcludedChampionSlugs,
  getLabel,
  getDescription,
}) {
  return (
    <section className="min-w-0">
      <div className="flex items-center justify-between gap-3 border-b border-white/8 pb-3">
        <div>
          <p className="text-[10px] uppercase tracking-[0.2em] text-[var(--ink-muted)]">
            {title}
          </p>
          {note ? <p className="mt-1 text-[11px] text-[var(--ink-muted)]">{note}</p> : null}
        </div>
        <p className="text-[11px] text-[var(--ink-muted)]">
          {countFilled(values)}/5
        </p>
      </div>

      <div className="mt-4 grid gap-3">
        {values.map((value, index) => (
          <ChampionCombobox
            key={`${title}-${index}-${value || "empty"}`}
            champions={champions}
            value={value}
            onChange={(nextValue) => onChange(index, nextValue)}
            excludedChampionSlugs={getExcludedChampionSlugs(index)}
            label={getLabel(index)}
            description={getDescription(index)}
          />
        ))}
      </div>
    </section>
  );
}

function BanStrip({
  title,
  note,
  values,
  onChange,
  champions,
  getExcludedChampionSlugs,
}) {
  return (
    <section className="min-w-0">
      <div className="flex items-center justify-between gap-3 border-b border-white/8 pb-3">
        <div>
          <p className="text-[10px] uppercase tracking-[0.2em] text-[var(--ink-muted)]">
            {title}
          </p>
          <p className="mt-1 text-[11px] text-[var(--ink-muted)]">{note}</p>
        </div>
        <p className="text-[11px] text-[var(--ink-muted)]">
          {countFilled(values)}/5
        </p>
      </div>

      <div className="mt-4 flex flex-wrap gap-2 sm:flex-nowrap">
        {values.map((value, index) => (
          <ChampionCombobox
            key={`${title}-${index}-${value || "empty"}`}
            champions={champions}
            value={value}
            onChange={(nextValue) => onChange(index, nextValue)}
            excludedChampionSlugs={getExcludedChampionSlugs(index)}
            compact
          />
        ))}
      </div>
    </section>
  );
}

function CandidateAnalysisPanel({
  analysis,
  champion,
  isLocked,
  onLock,
  onUnlock,
}) {
  if (!analysis || !champion) {
    return null;
  }

  return (
    <section className="mt-5 border-t border-white/8 pt-4">
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_18rem]">
        <div className="flex min-w-0 items-start gap-3">
          <ChampionAvatar
            champion={champion}
            sizeClassName="h-16 w-16"
            radiusClassName="rounded-[1rem]"
          />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <p className="text-[9px] uppercase tracking-[0.2em] text-[var(--gold-strong)]">
                Your current idea
              </p>
              <p className="text-[9px] uppercase tracking-[0.18em] text-[var(--ink-muted)]">
                {analysis.fitLabel}
              </p>
            </div>
            <h3 className="mt-1 text-[1.05rem] font-medium text-[var(--ink-strong)]">
              {analysis.name}
            </h3>
            <p className="mt-1 text-[11px] text-[var(--ink-muted)]">
              {analysis.title}
            </p>
            <p className="mt-3 max-w-3xl text-[12px] leading-5 text-[var(--ink-strong)]">
              {analysis.summary}
            </p>
          </div>
        </div>

        <div className="grid gap-3">
          <div className="border border-white/10 px-3 py-3">
            <p className="text-[9px] uppercase tracking-[0.18em] text-[var(--ink-muted)]">
              Quick read
            </p>
            <p className="mt-2 text-[12px] leading-5 text-[var(--ink-strong)]">
              Score {analysis.score || 0} • Confidence {analysis.confidence || 0}% •
              Gap to top {analysis.deltaFromTop || 0}
            </p>
            {analysis.topReference ? (
              <p className="mt-1 text-[11px] leading-5 text-[var(--ink-muted)]">
                Current best alternative: {analysis.topReference.name} (
                {analysis.topReference.score})
              </p>
            ) : null}
          </div>

          <div className="flex flex-wrap gap-2">
            {isLocked ? (
              <button
                type="button"
                onClick={onUnlock}
                className="inline-flex min-h-10 items-center justify-center border border-white/10 px-4 text-[12px] font-medium text-[var(--ink-strong)] transition hover:bg-white/8"
              >
                Unlock Current Pick
              </button>
            ) : (
              <button
                type="button"
                onClick={onLock}
                className="inline-flex min-h-10 items-center justify-center bg-[var(--gold-strong)] px-4 text-[12px] font-medium text-[var(--surface-ink)] transition hover:brightness-105"
              >
                Lock Current Pick
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <div>
          <p className="text-[9px] uppercase tracking-[0.18em] text-[var(--ink-muted)]">
            Why it can work
          </p>
          <ul className="mt-2 space-y-2">
            {(analysis.reasons || []).slice(0, 3).map((reason) => (
              <li key={reason} className="text-[12px] leading-5 text-[var(--ink-strong)]">
                {reason}
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="text-[9px] uppercase tracking-[0.18em] text-[var(--ink-muted)]">
            Watch out
          </p>
          <div className="mt-2 space-y-2">
            {analysis.matchupSummary ? (
              <p className="text-[12px] leading-5 text-[var(--ink-strong)]">
                {analysis.matchupSummary}
              </p>
            ) : null}
            {(analysis.riskNotes || [])
              .slice(0, 2)
              .map((note) => (
                <p key={note} className="text-[12px] leading-5 text-[var(--ink-strong)]">
                  {note}
                </p>
              ))}
            {!analysis.matchupSummary && !(analysis.riskNotes || []).length ? (
              <p className="text-[12px] leading-5 text-[var(--ink-muted)]">
                {analysis.caution || "No major caution is currently flagged."}
              </p>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}

function SuggestionTabs({
  recommendations,
  selectedSlug,
  onSelect,
  lockedChampionSlug,
}) {
  if (!recommendations.length) {
    return null;
  }

  return (
    <div className="overflow-x-auto">
      <div className="flex min-w-max gap-2">
        {recommendations.map((recommendation, index) => {
          const isSelected = recommendation.slug === selectedSlug;
          const isLocked = recommendation.slug === lockedChampionSlug;

          return (
            <button
              key={recommendation.slug}
              type="button"
              onClick={() => onSelect(recommendation.slug)}
              className={`flex min-w-[10.5rem] items-center gap-2 border px-3 py-2 text-left transition ${
                isSelected
                  ? "border-[var(--gold-strong)] bg-white/8"
                  : "border-white/10 bg-white/4 hover:bg-white/7"
              }`}
            >
              <span className="text-[9px] uppercase tracking-[0.18em] text-[var(--ink-muted)]">
                {index + 1}
              </span>
              <ChampionAvatar
                champion={recommendation}
                sizeClassName="h-10 w-10"
                radiusClassName="rounded-[0.85rem]"
              />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[12px] font-medium text-[var(--ink-strong)]">
                  {recommendation.name}
                </span>
                <span className="mt-0.5 block text-[10px] text-[var(--ink-muted)]">
                  {recommendation.score}
                  {isLocked ? " • locked" : ""}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function EmptyRecommendations({ isLoading }) {
  return (
    <div className="border border-dashed border-white/10 px-4 py-6 text-[12px] text-[var(--ink-muted)]">
      {isLoading
        ? "Refreshing the top fits for this draft."
        : "Pick your role and fill the lobby state to unlock the first recommendation."}
    </div>
  );
}

export default function LeagueAssistantApp({
  initialBootstrap,
  initialError,
  initialSession,
}) {
  const [bootstrap] = useState(initialBootstrap);
  const [bootstrapError] = useState(initialError);
  const [role, setRole] = useState(
    initialSession?.role && ROLES.includes(initialSession.role)
      ? initialSession.role
      : initialBootstrap?.roles?.includes("adc")
        ? "adc"
        : initialBootstrap?.roles?.[0] || "adc"
  );
  const [alliedPicks, setAlliedPicks] = useState(
    hydrateAlliedPicks(initialSession, initialSession?.role || "adc")
  );
  const [enemyPicks, setEnemyPicks] = useState(
    normalizeSlots(initialSession?.enemyPicks)
  );
  const [alliedBans, setAlliedBans] = useState(
    normalizeSlots(initialSession?.alliedBans)
  );
  const [enemyBans, setEnemyBans] = useState(
    normalizeSlots(initialSession?.enemyBans)
  );
  const [lockedChampionSlug, setLockedChampionSlug] = useState(
    initialSession?.championSlug || ""
  );
  const [recommendations, setRecommendations] = useState([]);
  const [selectedRecommendationSlug, setSelectedRecommendationSlug] = useState("");
  const [selectedChampionAnalysis, setSelectedChampionAnalysis] = useState(null);
  const [boardSummary, setBoardSummary] = useState(null);
  const [laneOpponent, setLaneOpponent] = useState(null);
  const [recommendationError, setRecommendationError] = useState("");
  const [gamePlan, setGamePlan] = useState(null);
  const [gamePlanError, setGamePlanError] = useState("");
  const [isRecommendationLoading, setIsRecommendationLoading] = useState(false);
  const [isGamePlanLoading, setIsGamePlanLoading] = useState(false);
  const [isHydrated, setIsHydrated] = useState(Boolean(initialSession));
  const hasInitialSession = Boolean(initialSession);

  const champions = bootstrap?.champions || [];
  const currentRoleIndex = roleIndex(role);
  const candidateChampionSlug = getCandidateChampionSlug(alliedPicks, role);
  const championMap = new Map(
    champions.map((champion) => [champion.slug, champion])
  );
  const candidateChampion = championMap.get(candidateChampionSlug) || null;
  const lockedChampion = championMap.get(lockedChampionSlug) || null;
  const totalFilled = countFilled(alliedPicks) + countFilled(enemyPicks);
  const draftComplete = totalFilled === 10 && Boolean(lockedChampionSlug);
  const selectedRecommendation =
    recommendations.find((entry) => entry.slug === selectedRecommendationSlug) ||
    recommendations[0] ||
    null;
  const deferredDraft = useDeferredValue(
    JSON.stringify({
      role,
      alliedPicks,
      enemyPicks,
      alliedBans,
      enemyBans,
    })
  );

  const persistDraft = useEffectEvent((snapshot) => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
  });

  useEffect(() => {
    if (hasInitialSession) {
      return;
    }

    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);

      if (raw) {
        const payload = JSON.parse(raw);

        if (payload?.role && ROLES.includes(payload.role)) {
          setRole(payload.role);
        }

        setAlliedPicks(hydrateAlliedPicks(payload, payload?.role || "adc"));
        setEnemyPicks(normalizeSlots(payload?.enemyPicks));
        setAlliedBans(normalizeSlots(payload?.alliedBans));
        setEnemyBans(normalizeSlots(payload?.enemyBans));

        if (typeof payload?.lockedChampionSlug === "string") {
          setLockedChampionSlug(payload.lockedChampionSlug);
        }

        if (typeof payload?.selectedRecommendationSlug === "string") {
          setSelectedRecommendationSlug(payload.selectedRecommendationSlug);
        }
      }
    } catch {
      window.localStorage.removeItem(STORAGE_KEY);
    } finally {
      setIsHydrated(true);
    }
  }, [hasInitialSession]);

  useEffect(() => {
    if (hasInitialSession && !isHydrated) {
      setIsHydrated(true);
    }
  }, [hasInitialSession, isHydrated]);

  useEffect(() => {
    if (!isHydrated) {
      return;
    }

    persistDraft({
      role,
      alliedPicks,
      enemyPicks,
      alliedBans,
      enemyBans,
      lockedChampionSlug,
      selectedRecommendationSlug,
    });
  }, [
    alliedBans,
    alliedPicks,
    enemyBans,
    enemyPicks,
    isHydrated,
    lockedChampionSlug,
    role,
    selectedRecommendationSlug,
  ]);

  useEffect(() => {
    if (!bootstrap || !isHydrated) {
      return;
    }

    const controller = new AbortController();
    const payload = buildPickPayload(JSON.parse(deferredDraft));

    setIsRecommendationLoading(true);
    setRecommendationError("");

    postJson("/api/recommend/pick", payload, controller.signal)
      .then((response) => {
        startTransition(() => {
          const blockedChampionSlugs = new Set([
            ...alliedBans.filter(Boolean),
            ...enemyBans.filter(Boolean),
            candidateChampionSlug,
          ]);
          const serverRecommendations = (response.recommendations || [])
            .filter((entry) => !blockedChampionSlugs.has(entry.slug))
            .slice(0, 5);
          const visibleRecommendations = serverRecommendations.length
            ? serverRecommendations
            : buildFallbackRecommendations({
                champions,
                role,
                blockedChampionSlugs,
                boardSummary: response.boardSummary || null,
                laneOpponent: response.laneOpponent || null,
              });
          const fallbackTopRecommendation =
            visibleRecommendations[0] || serverRecommendations[0] || null;

          setRecommendations(visibleRecommendations);
          setBoardSummary(response.boardSummary || null);
          setLaneOpponent(response.laneOpponent || null);
          setSelectedChampionAnalysis(
            response.selectedChampionAnalysis ||
              buildClientCandidateAnalysis({
                candidateChampion,
                role,
                topRecommendation: fallbackTopRecommendation,
                boardSummary: response.boardSummary || null,
                laneOpponent: response.laneOpponent || null,
              })
          );
          setSelectedRecommendationSlug((currentValue) =>
            visibleRecommendations.some(
              (entry) => entry.slug === currentValue
            )
              ? currentValue
              : visibleRecommendations[0]?.slug || ""
          );
        });
      })
      .catch((error) => {
        if (controller.signal.aborted) {
          return;
        }

        setRecommendations([]);
        setSelectedChampionAnalysis(null);
        setBoardSummary(null);
        setLaneOpponent(null);
        setRecommendationError(
          error instanceof Error ? error.message : String(error)
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsRecommendationLoading(false);
        }
      });

    return () => {
      controller.abort();
    };
  }, [
    alliedBans,
    bootstrap,
    candidateChampion,
    candidateChampionSlug,
    deferredDraft,
    enemyBans,
    isHydrated,
    role,
  ]);

  useEffect(() => {
    if (!bootstrap || !draftComplete) {
      setGamePlan(null);
      return;
    }

    const controller = new AbortController();

    setIsGamePlanLoading(true);
    setGamePlanError("");

    postJson(
      "/api/recommend/game",
      buildGamePayload({
        role,
        alliedPicks,
        enemyPicks,
        alliedBans,
        enemyBans,
        lockedChampionSlug,
      }),
      controller.signal
    )
      .then((response) => {
        startTransition(() => {
          setGamePlan(response);
        });
      })
      .catch((error) => {
        if (controller.signal.aborted) {
          return;
        }

        setGamePlanError(error instanceof Error ? error.message : String(error));
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsGamePlanLoading(false);
        }
      });

    return () => {
      controller.abort();
    };
  }, [
    alliedBans,
    alliedPicks,
    bootstrap,
    draftComplete,
    enemyBans,
    enemyPicks,
    lockedChampionSlug,
    role,
  ]);

  function handleRoleChange(nextRole) {
    setRole(nextRole);
    setLockedChampionSlug("");
  }

  function handleAllyPickChange(index, nextValue) {
    setAlliedPicks((current) => updateSlot(current, index, nextValue));

    if (index === currentRoleIndex && lockedChampionSlug && lockedChampionSlug !== nextValue) {
      setLockedChampionSlug("");
    }
  }

  function handleEnemyPickChange(index, nextValue) {
    setEnemyPicks((current) => updateSlot(current, index, nextValue));
  }

  function handleAllyBanChange(index, nextValue) {
    setAlliedBans((current) => updateSlot(current, index, nextValue));
  }

  function handleEnemyBanChange(index, nextValue) {
    setEnemyBans((current) => updateSlot(current, index, nextValue));
  }

  function getPickExcludedChampionSlugs(team, index) {
    const currentValue = team === "ally" ? alliedPicks[index] : enemyPicks[index];

    return uniqueFilled([
      ...alliedPicks.filter((slug) => slug !== currentValue),
      ...enemyPicks.filter((slug) => slug !== currentValue),
      ...alliedBans,
      ...enemyBans,
    ]);
  }

  function getBanExcludedChampionSlugs(team, index) {
    const currentValue = team === "ally" ? alliedBans[index] : enemyBans[index];
    const sameTeamBans = team === "ally" ? alliedBans : enemyBans;

    return uniqueFilled([
      ...sameTeamBans.filter((slug) => slug !== currentValue),
      ...alliedPicks,
      ...enemyPicks,
    ]);
  }

  function getAllyLabel(index) {
    const slotRole = SLOT_ROLES[index];
    return slotRole === role
      ? `Your ${roleLabel(slotRole)}`
      : `Ally ${roleLabel(slotRole)}`;
  }

  function getAllyDescription(index) {
    return SLOT_ROLES[index] === role ? "Current idea" : "Known pick";
  }

  function getEnemyLabel(index) {
    return `Enemy ${roleLabel(SLOT_ROLES[index])}`;
  }

  function lockChampion(slug) {
    if (!slug) {
      return;
    }

    setAlliedPicks((current) =>
      currentRoleIndex >= 0 ? updateSlot(current, currentRoleIndex, slug) : current
    );
    setLockedChampionSlug(slug);
  }

  function resetDraft() {
    setAlliedPicks(createSlots());
    setEnemyPicks(createSlots());
    setAlliedBans(createSlots());
    setEnemyBans(createSlots());
    setLockedChampionSlug("");
    setRecommendations([]);
    setSelectedRecommendationSlug("");
    setSelectedChampionAnalysis(null);
    setBoardSummary(null);
    setLaneOpponent(null);
    setRecommendationError("");
    setGamePlan(null);
    setGamePlanError("");
    window.localStorage.removeItem(STORAGE_KEY);
  }

  if (!bootstrap) {
    return (
      <div className="mx-auto flex min-h-screen w-full max-w-4xl items-center px-5 py-10">
        <div className="w-full border border-rose-300/20 bg-[rgba(15,20,28,0.9)] px-6 py-7">
          <p className="text-[10px] uppercase tracking-[0.22em] text-rose-300/80">
            LeagueAssistant
          </p>
          <h1 className="mt-2 text-[1.5rem] font-medium text-white">
            Draft engine is offline.
          </h1>
          <p className="mt-3 text-[13px] leading-6 text-rose-100/80">
            {bootstrapError || "Bootstrap data could not be loaded from Directus."}
          </p>
        </div>
      </div>
    );
  }

  return (
    <main className="mx-auto w-full max-w-[1440px] px-3 py-3 sm:px-5 sm:py-5">
      <div className="border border-white/10 bg-[var(--surface-shell)] px-4 py-4 shadow-[0_30px_80px_rgba(0,0,0,0.28)] sm:px-5 sm:py-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/8 pb-4">
          <div>
            <p className="text-[10px] uppercase tracking-[0.22em] text-[var(--gold-strong)]">
              LeagueAssistant
            </p>
            <p className="mt-1 text-[12px] text-[var(--ink-muted)]">
              Draft-first pick help with authored rules and live board analysis.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-[11px] text-[var(--ink-muted)]">
            <span>Patch {bootstrap.currentPatch}</span>
            <span>•</span>
            <span>{champions.length} champions</span>
          </div>
        </div>

        <section className="mt-5 border border-white/8 bg-[rgba(8,14,22,0.72)] px-4 py-4 sm:px-5">
          <SectionHeading
            eyebrow="Step 1 · Draft builder"
            title="Build the lobby state"
            body="Pick your role first. Filling your own role slot is treated as the champion you are considering, so the engine can sanity-check it while still suggesting alternatives."
            aside={
              <div className="flex flex-wrap items-center gap-2">
                <RoleSelector role={role} onChange={handleRoleChange} />
                <button
                  type="button"
                  onClick={resetDraft}
                  className="inline-flex min-h-10 items-center justify-center border border-white/10 px-3 text-[12px] font-medium text-[var(--ink-strong)] transition hover:bg-white/8"
                >
                  Reset
                </button>
              </div>
            }
          />

          <div className="mt-5 grid gap-6 border-b border-white/8 pb-5 xl:grid-cols-2">
            <BanStrip
              title="Ally bans"
              note="Optional. Only the portrait is shown once a ban is placed."
              values={alliedBans}
              onChange={handleAllyBanChange}
              champions={champions}
              getExcludedChampionSlugs={(index) =>
                getBanExcludedChampionSlugs("ally", index)
              }
            />
            <BanStrip
              title="Enemy bans"
              note="Optional. Enemy can still ban what your side also banned."
              values={enemyBans}
              onChange={handleEnemyBanChange}
              champions={champions}
              getExcludedChampionSlugs={(index) =>
                getBanExcludedChampionSlugs("enemy", index)
              }
            />
          </div>

          <div className="mt-5 grid gap-6 xl:grid-cols-2">
            <DraftColumn
              title="Ally picks"
              note="Your selected role slot becomes your current candidate pick."
              values={alliedPicks}
              onChange={handleAllyPickChange}
              champions={champions}
              getExcludedChampionSlugs={(index) =>
                getPickExcludedChampionSlugs("ally", index)
              }
              getLabel={getAllyLabel}
              getDescription={getAllyDescription}
            />
            <DraftColumn
              title="Enemy picks"
              note="Track the enemy board as it gets revealed."
              values={enemyPicks}
              onChange={handleEnemyPickChange}
              champions={champions}
              getExcludedChampionSlugs={(index) =>
                getPickExcludedChampionSlugs("enemy", index)
              }
              getLabel={getEnemyLabel}
              getDescription={() => "Known pick"}
            />
          </div>

          <CandidateAnalysisPanel
            analysis={selectedChampionAnalysis}
            champion={candidateChampion}
            isLocked={lockedChampionSlug === candidateChampionSlug}
            onLock={() => lockChampion(candidateChampionSlug)}
            onUnlock={() => setLockedChampionSlug("")}
          />
        </section>

        <section className="mt-5 border border-white/8 bg-[rgba(8,14,22,0.72)] px-4 py-4 sm:px-5">
          <SectionHeading
            eyebrow="Step 2 · Recommendations"
            title="Compare the five best current fits"
            body="Only one recommendation is opened in detail at a time. Use the strip first if you just want the portrait, name, and score."
            aside={
              <div className="text-[11px] text-[var(--ink-muted)]">
                {isRecommendationLoading
                  ? "Refreshing..."
                  : `${recommendations.length} live suggestions`}
              </div>
            }
          />

          {recommendationError ? (
            <div className="mt-4 border border-rose-400/20 bg-rose-500/8 px-4 py-3 text-[12px] text-rose-100">
              {recommendationError}
            </div>
          ) : null}

          <div className="mt-4">
            {recommendations.length ? (
              <SuggestionTabs
                recommendations={recommendations}
                selectedSlug={selectedRecommendationSlug}
                onSelect={setSelectedRecommendationSlug}
                lockedChampionSlug={lockedChampionSlug}
              />
            ) : (
              <EmptyRecommendations isLoading={isRecommendationLoading} />
            )}
          </div>

          {selectedRecommendation ? (
            <div className="mt-4">
              <RecommendationCard
                recommendation={selectedRecommendation}
                laneOpponent={laneOpponent}
                boardSummary={boardSummary}
                candidateAnalysis={selectedChampionAnalysis}
                isLocked={lockedChampionSlug === selectedRecommendation.slug}
                onLock={lockChampion}
              />
            </div>
          ) : null}
        </section>

        <section className="mt-5 border border-white/8 bg-[rgba(8,14,22,0.72)] px-4 py-4 sm:px-5">
          <SectionHeading
            eyebrow="Step 3 · Game plan"
            title="Convert the locked pick into a playable plan"
            body="Bans are optional, but the full 5v5 pick board and one locked champion are required before the execution panel opens."
            aside={
              <div className="flex flex-wrap items-center gap-2 text-[11px] text-[var(--ink-muted)]">
                <span>{totalFilled}/10 picks known</span>
                {lockedChampion ? (
                  <>
                    <span>•</span>
                    <span>{lockedChampion.name} locked</span>
                  </>
                ) : null}
                {isGamePlanLoading ? (
                  <>
                    <span>•</span>
                    <span>Building plan...</span>
                  </>
                ) : null}
              </div>
            }
          />

          {gamePlanError ? (
            <div className="mt-4 border border-rose-400/20 bg-rose-500/8 px-4 py-3 text-[12px] text-rose-100">
              {gamePlanError}
            </div>
          ) : null}

          <div className="mt-4">
            <GamePlanPanel gamePlan={gamePlan} />
          </div>
        </section>
      </div>
    </main>
  );
}
