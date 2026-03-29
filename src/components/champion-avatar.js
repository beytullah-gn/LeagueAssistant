"use client";

function getChampionArt(champion) {
  return champion?.portraitUrl || champion?.splashUrl || "";
}

function getFallbackLabel(champion) {
  return String(champion?.name || "?")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((entry) => entry.charAt(0).toUpperCase())
    .join("");
}

export default function ChampionAvatar({
  champion,
  sizeClassName = "h-12 w-12",
  radiusClassName = "rounded-xl",
  className = "",
  ring = true,
  muted = false,
}) {
  const art = getChampionArt(champion);

  return (
    <div
      className={[
        "relative shrink-0 overflow-hidden border border-white/10 bg-[var(--surface-strong)]",
        sizeClassName,
        radiusClassName,
        muted ? "opacity-72" : "",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      style={
        art
          ? {
              backgroundImage: `linear-gradient(135deg, ${champion?.accentColor || "#8f6c2f"}40, rgba(5,12,20,0.2)), url(${art})`,
              backgroundPosition: "center",
              backgroundSize: "cover",
            }
          : undefined
      }
      aria-hidden="true"
    >
      {!art ? (
        <span className="flex h-full w-full items-center justify-center text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--ink-soft)]">
          {getFallbackLabel(champion)}
        </span>
      ) : null}
      {ring ? (
        <span className="pointer-events-none absolute inset-0 rounded-[inherit] ring-1 ring-inset ring-white/8" />
      ) : null}
    </div>
  );
}
