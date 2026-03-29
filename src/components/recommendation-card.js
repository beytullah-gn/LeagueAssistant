import ChampionAvatar from "@/components/champion-avatar";

function roleLabel(role) {
  return role === "adc"
    ? "ADC"
    : String(role || "")
        .charAt(0)
        .toUpperCase() + String(role || "").slice(1);
}

function formatRisk(value) {
  return String(value || "medium").replace("-", " ");
}

function Metric({ label, value }) {
  return (
    <div className="min-w-[4.25rem] border-l border-white/10 pl-3 first:border-l-0 first:pl-0">
      <p className="text-[9px] uppercase tracking-[0.18em] text-[var(--ink-muted)]">
        {label}
      </p>
      <p className="mt-1 text-[13px] font-medium text-[var(--ink-strong)]">
        {value}
      </p>
    </div>
  );
}

function InfoGroup({ label, items, emptyText }) {
  return (
    <div className="border-t border-white/8 pt-3">
      <p className="text-[9px] uppercase tracking-[0.2em] text-[var(--ink-muted)]">
        {label}
      </p>
      {items?.length ? (
        <ul className="mt-2 space-y-2">
          {items.map((item) => (
            <li
              key={item}
              className="text-[12px] leading-5 text-[var(--ink-strong)]"
            >
              {item}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-[11px] leading-5 text-[var(--ink-muted)]">
          {emptyText}
        </p>
      )}
    </div>
  );
}

function CompactChampion({ label, champion, role }) {
  if (!champion) {
    return null;
  }

  return (
    <div className="flex items-center gap-3">
      <ChampionAvatar
        champion={champion}
        sizeClassName="h-12 w-12"
        radiusClassName="rounded-[0.9rem]"
      />
      <div className="min-w-0">
        <p className="text-[9px] uppercase tracking-[0.18em] text-[var(--ink-muted)]">
          {label}
        </p>
        <p className="truncate text-[13px] font-medium text-[var(--ink-strong)]">
          {champion.name}
        </p>
        <p className="truncate text-[10px] text-[var(--ink-muted)]">
          {champion.title}
          {role ? ` • ${roleLabel(role)}` : ""}
        </p>
      </div>
    </div>
  );
}

export default function RecommendationCard({
  recommendation,
  laneOpponent,
  boardSummary,
  candidateAnalysis,
  isLocked,
  onLock,
}) {
  if (!recommendation) {
    return (
      <div className="border border-dashed border-white/10 px-4 py-6 text-[12px] text-[var(--ink-muted)]">
        Fill a few known picks to unlock the first recommendation.
      </div>
    );
  }

  const comparisonGap =
    candidateAnalysis &&
    candidateAnalysis.slug !== recommendation.slug &&
    typeof candidateAnalysis.deltaFromTop === "number"
      ? candidateAnalysis.deltaFromTop
      : null;

  return (
    <article className="border border-white/10 bg-[rgba(8,14,22,0.78)] px-4 py-4 sm:px-5">
      <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
        <div className="min-w-0 flex-1">
          <div className="flex items-start gap-3">
            <ChampionAvatar
              champion={recommendation}
              sizeClassName="h-16 w-16 sm:h-[4.5rem] sm:w-[4.5rem]"
              radiusClassName="rounded-[1rem]"
            />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <p className="text-[9px] uppercase tracking-[0.2em] text-[var(--gold-strong)]">
                  {recommendation.priorityTier} tier recommendation
                </p>
                <p className="text-[9px] uppercase tracking-[0.18em] text-[var(--ink-muted)]">
                  {formatRisk(recommendation.riskLevel)} risk
                </p>
              </div>
              <h2 className="mt-1 text-[1.25rem] font-medium leading-tight text-[var(--ink-strong)] sm:text-[1.45rem]">
                {recommendation.name}
              </h2>
              <p className="mt-1 text-[11px] text-[var(--ink-muted)]">
                {recommendation.title}
              </p>
              <p className="mt-3 max-w-3xl text-[12px] leading-5 text-[var(--ink-strong)]">
                {recommendation.identitySummary}
              </p>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-y-3">
            <Metric label="Score" value={recommendation.score} />
            <Metric label="Blind" value={recommendation.blindScore} />
            <Metric
              label="Conf"
              value={`${recommendation.confidence || 0}%`}
            />
            <Metric
              label="Future"
              value={recommendation.futureRisk || formatRisk(recommendation.riskLevel)}
            />
            <Metric
              label="Tree"
              value={recommendation.treeScore || recommendation.score}
            />
          </div>
        </div>

        <div className="flex shrink-0 flex-col items-stretch gap-3 xl:w-[14rem]">
          <button
            type="button"
            onClick={() => onLock(recommendation.slug)}
            className={`inline-flex min-h-10 items-center justify-center px-4 text-[12px] font-medium transition ${
              isLocked
                ? "bg-[var(--gold-strong)] text-[var(--surface-ink)]"
                : "border border-white/10 bg-white/5 text-[var(--ink-strong)] hover:bg-white/10"
            }`}
          >
            {isLocked ? "Locked For Game Plan" : "Lock This Pick"}
          </button>

          {comparisonGap !== null ? (
            <div className="border border-white/10 px-3 py-3">
              <p className="text-[9px] uppercase tracking-[0.18em] text-[var(--ink-muted)]">
                Versus your current idea
              </p>
              <p className="mt-2 text-[12px] leading-5 text-[var(--ink-strong)]">
                This option rates {comparisonGap} points above{" "}
                {candidateAnalysis.name} on the current board.
              </p>
            </div>
          ) : null}

          <div className="border border-white/10 px-3 py-3">
            <p className="text-[9px] uppercase tracking-[0.18em] text-[var(--ink-muted)]">
              Lane read
            </p>
            <p className="mt-2 text-[12px] leading-5 text-[var(--ink-strong)]">
              {recommendation.matchupSummary ||
                (laneOpponent
                  ? `${recommendation.name} is being judged into ${laneOpponent.name} for the current lane read.`
                  : "Lane opponent is still fuzzy, so the engine is leaning more on comp fit than matchup certainty.")}
            </p>
          </div>
        </div>
      </div>

      <div className="mt-5 grid gap-5 border-t border-white/8 pt-4 xl:grid-cols-[minmax(0,1.15fr)_minmax(18rem,0.85fr)]">
        <div className="grid gap-4 lg:grid-cols-2">
          <InfoGroup
            label="Why it works"
            items={recommendation.reasons}
            emptyText="The engine still needs a bit more draft context."
          />
          <InfoGroup
            label="Risk notes"
            items={recommendation.riskNotes}
            emptyText={
              recommendation.caution ||
              "No major warning is currently standing out for this pick."
            }
          />
          <InfoGroup
            label="Expected enemy answers"
            items={recommendation.expectedEnemyAnswers?.map((entry) =>
              `${entry.name}${entry.role ? ` • ${roleLabel(entry.role)}` : ""}`
            )}
            emptyText="No clear enemy punish pattern is leading the tree right now."
          />
          <InfoGroup
            label="Best allied follow-up"
            items={
              recommendation.bestFollowUp
                ? [
                    `${recommendation.bestFollowUp.name}${
                      recommendation.bestFollowUp.role
                        ? ` • ${roleLabel(recommendation.bestFollowUp.role)}`
                        : ""
                    }`,
                  ]
                : []
            }
            emptyText="The current line does not rely on a single mandatory follow-up champion."
          />
        </div>

        <div className="grid gap-4">
          <div className="border-t border-white/8 pt-3">
            <p className="text-[9px] uppercase tracking-[0.2em] text-[var(--ink-muted)]">
              Board pressure
            </p>
            <div className="mt-3 grid gap-3">
              <CompactChampion
                label="Likely lane opponent"
                champion={laneOpponent}
                role={laneOpponent?.role}
              />
              {boardSummary?.needs?.length ? (
                <p className="text-[12px] leading-5 text-[var(--ink-strong)]">
                  {boardSummary.needs[0]}
                </p>
              ) : null}
              {boardSummary?.enemyPressures?.length ? (
                <p className="text-[12px] leading-5 text-[var(--ink-muted)]">
                  {boardSummary.enemyPressures[0]}
                </p>
              ) : null}
            </div>
          </div>

          <div className="border-t border-white/8 pt-3">
            <p className="text-[9px] uppercase tracking-[0.2em] text-[var(--ink-muted)]">
              Draft profile
            </p>
            <div className="mt-3 flex flex-wrap gap-2 text-[10px] uppercase tracking-[0.16em] text-[var(--ink-soft)]">
              {(recommendation.roles || []).map((entry) => (
                <span key={`${recommendation.slug}-${entry}`}>{entry}</span>
              ))}
              {(recommendation.archetypes || []).slice(0, 4).map((entry) => (
                <span key={`${recommendation.slug}-arch-${entry}`}>{entry}</span>
              ))}
              {recommendation.damageProfile ? (
                <span>{recommendation.damageProfile}</span>
              ) : null}
              {recommendation.powerCurve ? <span>{recommendation.powerCurve}</span> : null}
            </div>
            <div className="mt-4 grid grid-cols-3 gap-3 text-[11px] text-[var(--ink-strong)]">
              <span>Mob {recommendation.mobilityTier}/5</span>
              <span>Dur {recommendation.durabilityTier}/5</span>
              <span>Ctl {recommendation.crowdControlTier}/5</span>
              <span>Eng {recommendation.engageTier}/5</span>
              <span>Util {recommendation.utilityTier}/5</span>
              <span>Obj {recommendation.objectiveTier}/5</span>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
