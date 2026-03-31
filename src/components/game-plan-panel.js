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

function fallbackLabel(value) {
  return String(value || "?")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((entry) => entry.charAt(0).toUpperCase())
    .join("");
}

function shortLabel(value, limit = 13) {
  const input = String(value || "").trim();

  if (!input) {
    return "?";
  }

  if (input.length <= limit) {
    return input;
  }

  return `${input.slice(0, limit - 1)}…`;
}

function AssetIcon({
  src,
  alt,
  fallback,
  sizeClassName = "h-10 w-10",
  radiusClassName = "rounded-lg",
}) {
  return (
    <div
      className={[
        "relative shrink-0 overflow-hidden border border-white/10 bg-[rgba(5,10,16,0.92)]",
        sizeClassName,
        radiusClassName,
      ].join(" ")}
      style={
        src
          ? {
              backgroundImage: `linear-gradient(135deg, rgba(200,160,82,0.14), rgba(5,10,16,0.08)), url(${src})`,
              backgroundPosition: "center",
              backgroundSize: "cover",
            }
          : undefined
      }
    >
      {src ? null : (
        <span className="flex h-full w-full items-center justify-center text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--ink-soft)]">
          {fallbackLabel(fallback || alt)}
        </span>
      )}
      <span className="pointer-events-none absolute inset-0 rounded-[inherit] ring-1 ring-inset ring-white/10" />
    </div>
  );
}

function PlanBlock({ label, children }) {
  return (
    <section className="min-w-0 border-t border-white/8 pt-3">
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

function AssetRail({ items, emptyText }) {
  if (!items?.length) {
    return (
      <p className="text-[11px] leading-5 text-[var(--ink-muted)]">{emptyText}</p>
    );
  }

  return (
    <div className="grid gap-2 grid-cols-[repeat(auto-fill,minmax(140px,1fr))]">  
      {items.map((item) => (
        <div
          key={item.key || item.name}
          title={item.name}
          className="flex min-w-0 items-center gap-2 border border-white/8 bg-[rgba(6,12,18,0.82)] px-2 py-2"
        >
          <AssetIcon
            src={item.imageUrl}
            alt={item.name}
            fallback={item.shortLabel || item.name}
            sizeClassName="h-9 w-9"
            radiusClassName="rounded-md"
          />
          <div className="min-w-0">
            <p className="truncate text-[11px] font-medium text-[var(--ink-strong)]">
              {shortLabel(item.shortLabel || item.name, 14)}
            </p>
            {item.note ? (
              <p className="truncate text-[10px] text-[var(--ink-muted)]">
                {item.note}
              </p>
            ) : null}
          </div>
        </div>
      ))}
    </div>
  );
}

function AbilityStrip({ abilities, emptyText }) {
  if (!abilities?.length) {
    return (
      <p className="text-[11px] leading-5 text-[var(--ink-muted)]">{emptyText}</p>
    );
  }

  return (
    <div className="grid gap-2 grid-cols-[repeat(auto-fill,minmax(100px,1fr))]">  
      {abilities.map((ability) => (
        <div
          key={`${ability.slot || "passive"}-${ability.name}`}
          title={ability.name}
          className="flex min-w-0 items-center gap-2 border border-white/8 bg-[rgba(6,12,18,0.82)] px-2 py-2"
        >
          <AssetIcon
            src={ability.imageUrl}
            alt={ability.name}
            fallback={ability.slot || ability.name}
            sizeClassName="h-9 w-9"
            radiusClassName="rounded-md"
          />
          <div className="min-w-0">
            <p className="text-[10px] uppercase tracking-[0.16em] text-[var(--gold-strong)]">
              {ability.slot || "P"}
            </p>
            <p className="truncate text-[11px] font-medium text-[var(--ink-strong)]">
              {shortLabel(ability.name, 14)}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}

function HelperRoute({ title, route, emptyText }) {
  if (!route) {
    return (
      <p className="text-[11px] leading-5 text-[var(--ink-muted)]">{emptyText}</p>
    );
  }

  return (
    <div className="border border-white/8 bg-[rgba(6,12,18,0.82)] px-3 py-3">
      <div className="flex min-w-0 items-center gap-2">
        <AssetIcon
          src={route.target?.imageUrl}
          alt={route.target?.name || title}
          fallback={route.target?.shortLabel || route.target?.name || title}
          sizeClassName="h-10 w-10"
          radiusClassName="rounded-md"
        />
        <div className="min-w-0">
          <p className="text-[10px] uppercase tracking-[0.16em] text-[var(--ink-muted)]">
            {title}
          </p>
          <p className="truncate text-[12px] font-medium text-[var(--ink-strong)]">
            {route.target?.name || "No target"}
          </p>
        </div>
      </div>
      {route.note ? (
        <p className="mt-2 text-[11px] leading-5 text-[var(--ink-soft)]">
          {route.note}
        </p>
      ) : null}
      <div className="mt-3">
        <AssetRail items={route.components} emptyText="No component path available." />
      </div>
    </div>
  );
}

function PivotCard({ pivot }) {
  if (!pivot) {
    return null;
  }

  return (
    <div className="border border-white/8 bg-[rgba(6,12,18,0.82)] px-3 py-3">
      <p className="text-[10px] uppercase tracking-[0.16em] text-[var(--ink-muted)]">
        {pivot.label}
      </p>
      <p className="mt-2 text-[11px] leading-5 text-[var(--ink-soft)]">
        {pivot.note}
      </p>
      <div className="mt-3">
        <AssetRail items={pivot.items} emptyText="No pivot options available." />
      </div>
    </div>
  );
}

function BootsTimingCard({ bootsPlan }) {
  if (!bootsPlan?.target) {
    return (
      <p className="text-[11px] leading-5 text-[var(--ink-muted)]">
        No boots timing guidance available.
      </p>
    );
  }

  return (
    <div className="border border-white/8 bg-[rgba(6,12,18,0.82)] px-3 py-3">
      <div className="flex min-w-0 items-center gap-2">
        <AssetIcon
          src={bootsPlan.target.imageUrl}
          alt={bootsPlan.target.name}
          fallback={bootsPlan.target.shortLabel || bootsPlan.target.name}
          sizeClassName="h-10 w-10"
          radiusClassName="rounded-md"
        />
        <div className="min-w-0">
          <p className="text-[10px] uppercase tracking-[0.16em] text-[var(--ink-muted)]">
            {bootsPlan.timingLabel}
          </p>
          <p className="truncate text-[12px] font-medium text-[var(--ink-strong)]">
            {bootsPlan.target.name}
          </p>
        </div>
      </div>
      <p className="mt-2 text-[11px] leading-5 text-[var(--ink-soft)]">
        {bootsPlan.note}
      </p>
      {bootsPlan.components?.length ? (
        <div className="mt-3">
          <AssetRail
            items={bootsPlan.components}
            emptyText="No base boots path available."
          />
        </div>
      ) : null}
    </div>
  );
}

function RecallCard({ recall }) {
  if (!recall) {
    return (
      <p className="text-[11px] leading-5 text-[var(--ink-muted)]">
        No recall plan available.
      </p>
    );
  }

  return (
    <div className="border border-white/8 bg-[rgba(6,12,18,0.82)] px-3 py-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[10px] uppercase tracking-[0.16em] text-[var(--ink-muted)]">
          {recall.label}
        </p>
        {recall.goldHint ? (
          <span className="border border-[var(--gold-strong)]/25 bg-[rgba(200,160,82,0.1)] px-2 py-1 text-[9px] font-medium uppercase tracking-[0.14em] text-[var(--gold-strong)]">
            {recall.goldHint}
          </span>
        ) : null}
      </div>
      <p className="mt-2 text-[11px] leading-5 text-[var(--ink-soft)]">
        {recall.note}
      </p>
      <div className="mt-3">
        <AssetRail items={recall.items} emptyText="No recall path available." />
      </div>
    </div>
  );
}

function LegacySkillOpening({ levels }) {
  if (!levels?.length) {
    return (
      <p className="text-[11px] leading-5 text-[var(--ink-muted)]">
        No opening levels available.
      </p>
    );
  }

  return (
    <div className="grid grid-cols-3 gap-2">
      {levels.map((entry) => (
        <div
          key={`${entry.level}-${entry.slot}`}
          title={`Level ${entry.level}: ${entry.spellName}`}
          className="border border-white/8 bg-[rgba(6,12,18,0.82)] px-2 py-2"
        >
          <p className="text-[9px] uppercase tracking-[0.16em] text-[var(--ink-muted)]">
            Lv {entry.level}
          </p>
          <div className="mt-2 flex items-center gap-2">
            <AssetIcon
              src={entry.imageUrl}
              alt={entry.spellName}
              fallback={entry.slot}
              sizeClassName="h-9 w-9"
              radiusClassName="rounded-md"
            />
            <div className="min-w-0">
              <p className="text-[10px] uppercase tracking-[0.16em] text-[var(--gold-strong)]">
                {entry.slot}
              </p>
              <p className="truncate text-[11px] font-medium text-[var(--ink-strong)]">
                {shortLabel(entry.spellName, 14)}
              </p>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function SkillTable({ skillPlan, spellMap }) {
  if (!skillPlan?.levels?.length) {
    return (
      <p className="text-[11px] leading-5 text-[var(--ink-muted)]">
        No full path available.
      </p>
    );
  }

  const slots = ["Q", "W", "E", "R"];
  const colTemplate = "40px repeat(18, 1fr)";

  return (
    <div className="min-w-0 w-full rounded border border-white/8 bg-[rgba(4,8,14,0.72)] px-2 py-2">
      {/* Level header */}
      <div
        className="grid mb-1"
        style={{ gridTemplateColumns: colTemplate }}
      >
        <div />
        {Array.from({ length: 18 }, (_, i) => i + 1).map((level) => (
          <div
            key={level}
            className="flex items-center justify-center text-[8px] font-medium text-[var(--ink-muted)]"
          >
            {level}
          </div>
        ))}
      </div>

      {/* Skill rows */}
      <div className="grid gap-[3px]">
        {slots.map((slot) => {
          const ability = spellMap.get(slot);

          return (
            <div
              key={slot}
              className="grid items-center"
              style={{ gridTemplateColumns: colTemplate }}
            >
              {/* Slot header */}
              <div
                className="flex items-center gap-1 pr-1"
                title={ability?.name || slot}
              >
                <AssetIcon
                  src={ability?.imageUrl}
                  alt={ability?.name || slot}
                  fallback={slot}
                  sizeClassName="h-6 w-6 shrink-0"
                  radiusClassName="rounded"
                />
                <span className="text-[9px] font-bold uppercase tracking-[0.1em] text-[var(--gold-strong)]">
                  {slot}
                </span>
              </div>

              {/* Level cells */}
              {skillPlan.levels.map((entry) => {
                const active = entry.slot === slot;

                return (
                  <div
                    key={`${slot}-${entry.level}`}
                    title={active ? `Level ${entry.level}: ${entry.spellName}` : undefined}
                    className={[
                      "aspect-square flex items-center justify-center border text-[8px] font-bold leading-none",
                      active
                        ? "border-[var(--gold-strong)]/65 bg-[rgba(200,160,82,0.2)] text-[var(--gold-strong)]"
                        : "border-white/6 bg-[rgba(255,255,255,0.025)]",
                    ].join(" ")}
                  >
                    {active ? (
                      <span>{entry.level}</span>
                    ) : null}
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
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
  const itemPlan = guide.itemPlan || {
    starter: [],
    core: [],
    situational: [],
    boots: [],
    helper: null,
  };
  const skillPlan = guide.skillPlan || {
    opening: [],
    levels: [],
    maxOrder: [],
    notes: "",
  };
  const kit = guide.kit || {
    passive: guide.passive?.name
      ? {
          name: guide.passive.name,
          imageUrl: guide.passive.imageUrl || "",
        }
      : null,
    spells: (guide.spells || []).slice(0, 4).map((spell) => ({
      slot: spell.slot,
      name: spell.name,
      imageUrl: spell.imageUrl || "",
    })),
  };
  const openingLevels = skillPlan.opening || [];
  const kitAbilities = [
    kit.passive
      ? {
          slot: "P",
          name: kit.passive.name,
          imageUrl: kit.passive.imageUrl || "",
        }
      : null,
    ...(kit.spells || []),
  ].filter(Boolean);
  const spellMap = new Map((kit.spells || []).map((spell) => [spell.slot, spell]));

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
        <div className="grid min-w-0 gap-4">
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

        <div className="grid min-w-0 gap-4">
          <PlanBlock label="Build path">
            <div className="grid min-w-0 gap-3">
              <div>
                <p className="text-[10px] uppercase tracking-[0.16em] text-[var(--ink-muted)]">
                  Start
                </p>
                <div className="mt-2">
                  <AssetRail
                    items={itemPlan.starter}
                    emptyText="No starter guidance available."
                  />
                </div>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-[0.16em] text-[var(--ink-muted)]">
                  Core
                </p>
                <div className="mt-2">
                  <AssetRail items={itemPlan.core} emptyText="No core path available." />
                </div>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-[0.16em] text-[var(--ink-muted)]">
                  Flex
                </p>
                <div className="mt-2">
                  <AssetRail
                    items={itemPlan.situational}
                    emptyText="No situational branch available."
                  />
                </div>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-[0.16em] text-[var(--ink-muted)]">
                  Boots
                </p>
                <div className="mt-2">
                  <AssetRail items={itemPlan.boots} emptyText="No boots guidance available." />
                </div>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-[0.16em] text-[var(--ink-muted)]">
                  Purchase helper
                </p>
                <div className="mt-2 grid min-w-0 gap-3">
                  <RecallCard recall={itemPlan.helper?.firstRecall} />
                  {(itemPlan.helper?.economyBranches || []).map((branch) => (
                    <RecallCard key={branch.state} recall={branch} />
                  ))}
                  <BootsTimingCard bootsPlan={itemPlan.helper?.bootsPlan} />
                  <HelperRoute
                    title="First item route"
                    route={itemPlan.helper?.firstItem}
                    emptyText="No first item route available."
                  />
                  <HelperRoute
                    title="Second item route"
                    route={itemPlan.helper?.secondItem}
                    emptyText="No second item route available."
                  />
                  <HelperRoute
                    title="Third item route"
                    route={itemPlan.helper?.thirdItem}
                    emptyText="No third item route available."
                  />
                  {(itemPlan.helper?.pivots || []).map((pivot) => (
                    <PivotCard key={pivot.label} pivot={pivot} />
                  ))}
                </div>
              </div>
            </div>
          </PlanBlock>

          <PlanBlock label="Skill plan">
            <div className="grid min-w-0 gap-3">
              <div>
                <p className="text-[10px] uppercase tracking-[0.16em] text-[var(--ink-muted)]">
                  Opening levels 1-3
                </p>
                <div className="mt-2">
                  <LegacySkillOpening levels={openingLevels} />
                </div>
              </div>
              <div className="border border-white/8 bg-[rgba(6,12,18,0.82)] px-3 py-3">
                <p className="text-[10px] uppercase tracking-[0.16em] text-[var(--ink-muted)]">
                  Max order
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {(skillPlan.maxOrder || []).map((slot) => (
                    <span
                      key={slot}
                      className="border border-[var(--gold-strong)]/30 bg-[rgba(200,160,82,0.12)] px-2 py-1 text-[10px] font-medium uppercase tracking-[0.16em] text-[var(--gold-strong)]"
                    >
                      {slot}
                    </span>
                  ))}
                </div>
                {skillPlan.notes ? (
                  <p className="mt-2 text-[11px] leading-5 text-[var(--ink-soft)]">
                    {skillPlan.notes}
                  </p>
                ) : null}
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-[0.16em] text-[var(--ink-muted)]">
                  Full 1-18 table
                </p>
                <div className="mt-2">
                  <SkillTable skillPlan={skillPlan} spellMap={spellMap} />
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
            <AbilityStrip
              abilities={kitAbilities}
              emptyText="No ability refresher is currently available."
            />
          </PlanBlock>
        </div>
      </div>
    </article>
  );
}
