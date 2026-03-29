import ChampionAvatar from "@/components/champion-avatar";

function renderList(items, emptyText) {
  if (!items?.length) {
    return (
      <p className="text-[11px] leading-5 text-[var(--ink-muted)]">{emptyText}</p>
    );
  }

  return (
    <ul className="space-y-2">
      {items.map((item) => (
        <li key={item} className="text-[12px] leading-5 text-[var(--ink-strong)]">
          {item}
        </li>
      ))}
    </ul>
  );
}

function PlanBlock({ label, children }) {
  return (
    <section className="border-t border-white/8 pt-3">
      <p className="text-[9px] uppercase tracking-[0.18em] text-[var(--ink-muted)]">
        {label}
      </p>
      <div className="mt-2">{children}</div>
    </section>
  );
}

function Metric({ label, value }) {
  return (
    <div className="border-l border-white/10 pl-3 first:border-l-0 first:pl-0">
      <p className="text-[9px] uppercase tracking-[0.18em] text-[var(--ink-muted)]">
        {label}
      </p>
      <p className="mt-1 text-[12px] font-medium text-[var(--ink-strong)]">
        {value}
      </p>
    </div>
  );
}

export default function GamePlanPanel({ gamePlan }) {
  if (!gamePlan?.guide) {
    return (
      <div className="border border-dashed border-white/10 px-4 py-5">
        <p className="text-[10px] uppercase tracking-[0.2em] text-[var(--ink-muted)]">
          Execution panel locked
        </p>
        <h3 className="mt-2 text-[1.15rem] font-medium text-[var(--ink-strong)]">
          Finish the draft and lock a champion.
        </h3>
        <div className="mt-4 space-y-2 text-[12px] leading-5 text-[var(--ink-muted)]">
          <p>1. Fill all 10 pick slots.</p>
          <p>2. Keep one champion locked as your intended pick.</p>
          <p>3. The panel will open lane rules, build path, and fail states.</p>
        </div>
      </div>
    );
  }

  const { guide } = gamePlan;
  const keyPlan = [guide.firstWindow, guide.objectivePlan].filter(Boolean);

  return (
    <article className="border border-white/10 bg-[rgba(8,14,22,0.78)] px-4 py-4 sm:px-5">
      <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <ChampionAvatar
            champion={guide.champion}
            sizeClassName="h-16 w-16 sm:h-[4.5rem] sm:w-[4.5rem]"
            radiusClassName="rounded-[1rem]"
          />
          <div className="min-w-0">
            <p className="text-[9px] uppercase tracking-[0.2em] text-[var(--gold-strong)]">
              Execution plan
            </p>
            <h2 className="mt-1 text-[1.2rem] font-medium text-[var(--ink-strong)] sm:text-[1.4rem]">
              {guide.champion.name}
            </h2>
            <p className="mt-1 text-[11px] text-[var(--ink-muted)]">
              {guide.champion.title} • {gamePlan.role}
            </p>
            <p className="mt-3 max-w-3xl text-[12px] leading-5 text-[var(--ink-strong)]">
              {guide.overview}
            </p>
          </div>
        </div>

        <div className="grid gap-3 xl:w-[16rem]">
          <div className="border border-white/10 px-3 py-3">
            <p className="text-[9px] uppercase tracking-[0.18em] text-[var(--ink-muted)]">
              Guide source
            </p>
            <p className="mt-2 text-[12px] leading-5 text-[var(--ink-strong)]">
              {guide.guideSelection?.label || guide.source}
            </p>
            <p className="mt-1 text-[11px] leading-5 text-[var(--ink-muted)]">
              {guide.guideSelection?.detail || "Blended with live draft context."}
            </p>
          </div>
          <div className="border border-white/10 px-3 py-3">
            <p className="text-[9px] uppercase tracking-[0.18em] text-[var(--ink-muted)]">
              Confidence
            </p>
            <p className="mt-2 text-[12px] leading-5 text-[var(--ink-strong)]">
              {guide.confidence || 0}% confidence • {String(
                guide.riskLevel || "medium"
              ).replace("-", " ")} risk
            </p>
          </div>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap gap-y-3 border-t border-white/8 pt-4">
        <Metric label="Lane" value={guide.matchupSummary || "Draft-based"} />
        <Metric label="Damage" value={guide.damageProfile || "mixed"} />
        <Metric label="Curve" value={guide.powerCurve || "balanced"} />
        <Metric label="Mob" value={`${guide.mobilityTier || 0}/5`} />
        <Metric label="Obj" value={`${guide.objectiveTier || 0}/5`} />
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
        <div className="grid gap-4">
          <PlanBlock label="Execution checklist">
            {renderList(
              guide.executionChecklist,
              "Checklist expands after more exact matchup memory is available."
            )}
          </PlanBlock>
          <PlanBlock label="Lane rules">
            {renderList(
              guide.laneRules,
              guide.lanePlan || "No extra lane rules available."
            )}
          </PlanBlock>
          <PlanBlock label="Key windows">
            {renderList(
              keyPlan,
              "Play around your first clean tempo window and the next objective setup."
            )}
          </PlanBlock>
          <PlanBlock label="Target priority">
            {renderList(
              guide.targetPriority,
              "Hit the closest punishable target without breaking your formation."
            )}
          </PlanBlock>
          <PlanBlock label="Fail conditions">
            {renderList(
              guide.failConditions || guide.riskNotes,
              guide.threatNotes || "No extra fail condition is currently flagged."
            )}
          </PlanBlock>
        </div>

        <div className="grid gap-4">
          <PlanBlock label="Build path">
            <div className="space-y-3">
              <div>
                <p className="text-[10px] uppercase tracking-[0.16em] text-[var(--ink-muted)]">
                  Start
                </p>
                <div className="mt-1">
                  {renderList(guide.starterItems, "No starter guidance available.")}
                </div>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-[0.16em] text-[var(--ink-muted)]">
                  Core
                </p>
                <div className="mt-1">
                  {renderList(guide.coreItems, "No core path available.")}
                </div>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-[0.16em] text-[var(--ink-muted)]">
                  Flex
                </p>
                <div className="mt-1">
                  {renderList(
                    guide.situationalItems,
                    "No situational branch available."
                  )}
                </div>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-[0.16em] text-[var(--ink-muted)]">
                  Boots
                </p>
                <div className="mt-1">
                  {renderList(guide.boots, "No boots guidance available.")}
                </div>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-[0.16em] text-[var(--ink-muted)]">
                  Skill order
                </p>
                <div className="mt-1">
                  {renderList(guide.skillOrder, "No skill order available.")}
                </div>
              </div>
            </div>
          </PlanBlock>

          <PlanBlock label="Pattern read">
            <div className="space-y-3">
              <div>
                <p className="text-[10px] uppercase tracking-[0.16em] text-[var(--ink-muted)]">
                  Allied pattern
                </p>
                <p className="mt-1 text-[12px] leading-5 text-[var(--ink-strong)]">
                  {guide.alliedPattern?.summary || guide.midGamePlan}
                </p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-[0.16em] text-[var(--ink-muted)]">
                  Enemy pattern
                </p>
                <p className="mt-1 text-[12px] leading-5 text-[var(--ink-strong)]">
                  {guide.enemyPattern?.summary || guide.teamfightPlan}
                </p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-[0.16em] text-[var(--ink-muted)]">
                  Threat note
                </p>
                <p className="mt-1 text-[12px] leading-5 text-[var(--ink-strong)]">
                  {guide.threatNotes}
                </p>
              </div>
            </div>
          </PlanBlock>

          <PlanBlock label="Kit refresher">
            <div className="space-y-2">
              {guide.passive?.name ? (
                <div>
                  <p className="text-[10px] uppercase tracking-[0.16em] text-[var(--ink-muted)]">
                    Passive
                  </p>
                  <p className="mt-1 text-[12px] leading-5 text-[var(--ink-strong)]">
                    {guide.passive.name}
                  </p>
                </div>
              ) : null}
              {(guide.spells || []).slice(0, 4).map((spell) => (
                <div key={`${guide.champion.slug}-${spell.slot}`}>
                  <p className="text-[10px] uppercase tracking-[0.16em] text-[var(--ink-muted)]">
                    {spell.slot}
                  </p>
                  <p className="mt-1 text-[12px] leading-5 text-[var(--ink-strong)]">
                    {spell.name}
                  </p>
                </div>
              ))}
            </div>
          </PlanBlock>
        </div>
      </div>
    </article>
  );
}
