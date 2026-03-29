"use client";

import { useDeferredValue, useRef, useState } from "react";
import ChampionAvatar from "@/components/champion-avatar";

function normalizeText(value) {
  return String(value || "")
    .trim()
    .toLowerCase();
}

function getSelectedChampion(champions, value) {
  return champions.find((champion) => champion.slug === value) || null;
}

function buildSearchScore(champion, normalizedQuery) {
  if (!normalizedQuery) {
    return 1;
  }

  const name = normalizeText(champion.name);
  const title = normalizeText(champion.title);
  const slug = normalizeText(champion.slug);
  const queryTokens = normalizedQuery.split(/\s+/).filter(Boolean);
  const haystack = `${name} ${title} ${slug}`;

  if (queryTokens.some((token) => !haystack.includes(token))) {
    return -1;
  }

  let score = 0;

  if (name === normalizedQuery || slug === normalizedQuery) score += 1200;
  if (name.startsWith(normalizedQuery)) score += 900;
  if (title.startsWith(normalizedQuery)) score += 520;
  if (slug.startsWith(normalizedQuery)) score += 420;
  if (name.includes(normalizedQuery)) score += 260;
  if (title.includes(normalizedQuery)) score += 180;

  return score;
}

function buildVisibleChampions(
  champions,
  normalizedQuery,
  excludedChampionSlugs,
  currentValue
) {
  const excluded = new Set(excludedChampionSlugs.filter(Boolean));

  return champions
    .filter(
      (champion) => champion.slug === currentValue || !excluded.has(champion.slug)
    )
    .map((champion) => ({
      ...champion,
      score: buildSearchScore(champion, normalizedQuery),
    }))
    .filter((champion) => champion.score >= 0)
    .sort((left, right) => {
      if (left.score !== right.score) {
        return right.score - left.score;
      }

      return left.name.localeCompare(right.name);
    })
    .slice(0, 10);
}

function moveActiveIndex(results, currentIndex, direction) {
  if (results.length === 0) {
    return -1;
  }

  if (currentIndex < 0) {
    return direction > 0 ? 0 : results.length - 1;
  }

  return (currentIndex + direction + results.length) % results.length;
}

function CompactTrigger({ selectedChampion, isOpen, onOpen }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className={`group relative flex h-14 w-14 items-center justify-center overflow-hidden border transition ${
        isOpen
          ? "border-[var(--gold-strong)] bg-[rgba(18,28,40,0.96)]"
          : "border-white/10 bg-[rgba(10,17,26,0.94)] hover:border-white/20 hover:bg-[rgba(14,22,33,0.98)]"
      }`}
      aria-label={selectedChampion ? selectedChampion.name : "Select banned champion"}
    >
      {selectedChampion ? (
        <ChampionAvatar
          champion={selectedChampion}
          sizeClassName="h-full w-full"
          radiusClassName="rounded-none"
          ring={false}
        />
      ) : (
        <span className="relative text-[10px] font-medium uppercase tracking-[0.18em] text-[var(--ink-muted)]">
          Ban
        </span>
      )}

      {!selectedChampion ? (
        <span className="pointer-events-none absolute inset-0 bg-[linear-gradient(135deg,rgba(200,160,82,0.08),transparent_55%)]" />
      ) : null}
    </button>
  );
}

export default function ChampionCombobox({
  champions,
  label,
  description,
  value,
  onChange,
  excludedChampionSlugs = [],
  compact = false,
}) {
  const selectedChampion = getSelectedChampion(champions, value);
  const [query, setQuery] = useState(selectedChampion?.name || "");
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const inputRef = useRef(null);
  const deferredQuery = useDeferredValue(query);
  const normalizedQuery = normalizeText(deferredQuery);
  const visibleChampions = buildVisibleChampions(
    champions,
    normalizedQuery,
    excludedChampionSlugs,
    value
  );

  function openMenu(withFocus = true) {
    setIsOpen(true);
    setActiveIndex(-1);

    window.setTimeout(() => {
      if (withFocus) {
        inputRef.current?.focus();
        inputRef.current?.select();
      }
    }, 0);
  }

  function closeMenu() {
    setIsOpen(false);
    setActiveIndex(-1);
    setQuery(selectedChampion?.name || "");
  }

  function handleSelect(championSlug) {
    const champion = visibleChampions.find((entry) => entry.slug === championSlug);

    if (!champion) {
      return;
    }

    onChange(champion.slug);
    setQuery(champion.name);
    setIsOpen(false);
    setActiveIndex(-1);
  }

  function handleInputChange(event) {
    const nextQuery = event.target.value;
    setQuery(nextQuery);
    setIsOpen(true);
    setActiveIndex(-1);

    if (value) {
      onChange("");
    }
  }

  function handleKeyDown(event) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setIsOpen(true);
      setActiveIndex((currentIndex) =>
        moveActiveIndex(visibleChampions, currentIndex, 1)
      );
      return;
    }

    if (event.key === "ArrowUp") {
      event.preventDefault();
      setIsOpen(true);
      setActiveIndex((currentIndex) =>
        moveActiveIndex(visibleChampions, currentIndex, -1)
      );
      return;
    }

    if (event.key === "Enter") {
      const candidate = visibleChampions[activeIndex >= 0 ? activeIndex : 0];

      if (candidate) {
        event.preventDefault();
        handleSelect(candidate.slug);
      }

      return;
    }

    if (event.key === "Escape") {
      closeMenu();
    }
  }

  function handleClear() {
    onChange("");
    setQuery("");
    openMenu(!compact);
  }

  return (
    <div className={`relative ${isOpen ? "z-[220]" : "z-10"}`}>
      {!compact ? (
        <div className="mb-2 flex items-center justify-between gap-3">
          <label className="text-[10px] font-medium uppercase tracking-[0.22em] text-[var(--ink-soft)]">
            {label}
          </label>
          {description ? (
            <span className="text-[10px] text-[var(--ink-muted)]">
              {description}
            </span>
          ) : null}
        </div>
      ) : null}

      {compact ? (
        <div className="relative">
          <CompactTrigger
            selectedChampion={selectedChampion}
            isOpen={isOpen}
            onOpen={() => openMenu(true)}
          />
          {selectedChampion ? (
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                handleClear();
              }}
              className="absolute -right-1 -top-1 inline-flex h-5 w-5 items-center justify-center rounded-full border border-white/12 bg-[rgba(6,10,16,0.92)] text-[9px] text-[var(--ink-soft)] transition hover:border-white/20 hover:text-[var(--ink-strong)]"
              aria-label="Clear banned champion"
            >
              ×
            </button>
          ) : null}
        </div>
      ) : (
        <div className="overflow-hidden border border-white/10 bg-[linear-gradient(180deg,rgba(13,21,31,0.98),rgba(9,15,23,0.94))] shadow-[inset_0_1px_0_rgba(255,255,255,0.03)] transition-colors focus-within:border-[var(--gold-strong)]/45">
          <div className="flex min-h-[3.6rem] items-center gap-3 px-3 py-2.5">
            <ChampionAvatar
              champion={selectedChampion}
              sizeClassName="h-11 w-11"
              radiusClassName="rounded-[0.9rem]"
              muted={!selectedChampion}
            />

            <div className="min-w-0 flex-1">
              <input
                ref={inputRef}
                value={query}
                onChange={handleInputChange}
                onFocus={() => openMenu(false)}
                onBlur={() => {
                  window.setTimeout(() => {
                    closeMenu();
                  }, 120);
                }}
                onKeyDown={handleKeyDown}
                placeholder="Search champion"
                className="w-full bg-transparent text-[13px] font-medium text-[var(--ink-strong)] outline-none placeholder:text-[var(--ink-muted)]"
              />
              <p className="mt-0.5 truncate text-[10px] text-[var(--ink-muted)]">
                {selectedChampion?.title || "Portrait, name, or title"}
              </p>
            </div>

            {query || value ? (
              <button
                type="button"
                onClick={handleClear}
                className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[var(--ink-muted)] transition hover:bg-white/6 hover:text-[var(--ink-strong)]"
                aria-label="Clear champion"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            ) : null}
          </div>
        </div>
      )}

      {isOpen ? (
        <div
          className={`absolute top-[calc(100%+10px)] overflow-hidden border border-[rgba(200,160,82,0.18)] bg-[#09131d] shadow-[0_30px_70px_rgba(0,0,0,0.62)] ${
            compact ? "left-0 w-[18rem] max-w-[calc(100vw-2rem)]" : "left-0 right-0"
          }`}
        >
          <div className="border-b border-white/8 bg-[linear-gradient(180deg,rgba(14,23,34,0.98),rgba(10,17,27,0.96))] px-3 py-3">
            <input
              ref={compact ? inputRef : undefined}
              value={query}
              onChange={handleInputChange}
              onKeyDown={handleKeyDown}
              onBlur={() => {
                window.setTimeout(() => {
                  closeMenu();
                }, 120);
              }}
              placeholder={compact ? "Search ban" : "Search champion"}
              className="w-full border border-white/10 bg-[rgba(4,9,15,0.86)] px-3 py-2 text-[12px] font-medium text-[var(--ink-strong)] outline-none placeholder:text-[var(--ink-muted)] focus:border-[var(--gold-strong)]/45"
            />
            {!compact && description ? (
              <p className="mt-2 text-[10px] text-[var(--ink-muted)]">
                {description}
              </p>
            ) : null}
          </div>

          {visibleChampions.length > 0 ? (
            <ul className="max-h-[20rem] overflow-y-auto py-1">
              {visibleChampions.map((champion, index) => {
                const isActive = index === (activeIndex >= 0 ? activeIndex : 0);

                return (
                  <li key={champion.slug}>
                    <button
                      type="button"
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={() => handleSelect(champion.slug)}
                      className={`flex w-full items-center gap-3 px-3 py-2.5 text-left transition ${
                        isActive
                          ? "bg-[rgba(255,255,255,0.08)]"
                          : "hover:bg-[rgba(255,255,255,0.05)]"
                      }`}
                    >
                      <ChampionAvatar
                        champion={champion}
                        sizeClassName="h-10 w-10"
                        radiusClassName="rounded-[0.8rem]"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-[12px] font-medium text-[var(--ink-strong)]">
                          {champion.name}
                        </p>
                        <p className="truncate text-[10px] text-[var(--ink-muted)]">
                          {champion.title}
                        </p>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="px-3 py-4 text-[11px] text-[var(--ink-muted)]">
              No matching champion found.
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}
