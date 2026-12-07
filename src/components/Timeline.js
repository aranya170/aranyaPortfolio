import React, { useEffect, useMemo, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { FiTag, FiGitBranch } from "react-icons/fi";
import "../styles/Timeline.css";
import { usePortfolio } from "../context/PortfolioContext";
import { foundEgg } from "./EasterEggs";

gsap.registerPlugin(ScrollTrigger);

// The timeline is a git-graph changelog, newest release first.
//  - `main` is the run of milestones.
//  - A "checkout" milestone opens a side branch and its "merge" milestone closes it (solid line).
//  - Milestones dated "… – Present" are branches that are still running (dashed, up to HEAD).
//  - A merge milestone's `details` are drawn as sub-commits sitting on that branch's line.
const BRANCH_NAMES = {
  idea: "tinkering",
  career: "side-quests",
  education: "university",
  research: "research",
  startup: "leadership",
  statistics: "skills",
};
const NAMED_COLORS = { campus: "#a78bfa", research: "#93c5fd", leadership: "#f5b544" };
const LANE_COLORS = ["#a78bfa", "#93c5fd", "#f5b544", "#f43f5e"];
const MAX_LANES = 4;
const MAIN_X = 13;
const LANE_GAP = 26;

const yearOf = (item) => item.year || item.timeframe || "";
const startYear = (text) => (String(text).match(/\d{4}/) || [""])[0];
const isOngoing = (text) => /present|now|ongoing/i.test(String(text));
const typeBranch = (item) => BRANCH_NAMES[item.type] || (item.type ? String(item.type).toLowerCase() : "feature");
const detailsOf = (item) => {
  let details = item.details;
  if (typeof details === "string") {
    try {
      details = JSON.parse(details);
    } catch (e) {
      details = [];
    }
  }
  return Array.isArray(details) ? details.filter((g) => g && (g.label || g.items?.length)) : [];
};
// A merge may close several branches ("campus,research"); the first owns the sub-commits
const branchList = (item) =>
  String(item.branch || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

// Lanes, in newest-first row indexes (row 0 = HEAD)
function buildLanes(rows) {
  const lanes = [];
  const add = (lane) => lanes.length < MAX_LANES && lanes.push(lane);

  rows.forEach((item, idx) => {
    if (item.branch_event !== "checkout" || !item.branch) return;
    const name = branchList(item)[0];
    const mergeIdx = rows.findIndex((r, j) => j < idx && r.branch_event === "merge" && branchList(r).includes(name));
    add({ name, origin: idx, end: mergeIdx === -1 ? 0 : mergeIdx, merged: mergeIdx !== -1, since: startYear(yearOf(item)) });
  });
  rows.forEach((item, idx) => {
    if (idx === 0 || item.branch_event || !isOngoing(yearOf(item))) return;
    add({ name: typeBranch(item), origin: idx, end: 0, merged: false, since: startYear(yearOf(item)) });
  });

  // Shorter branches sit closest to main so longer ones wrap around them without crossing
  lanes.sort((a, b) => a.origin - a.end - (b.origin - b.end));
  const used = new Set();
  return lanes.map((lane, k) => {
    let color = NAMED_COLORS[lane.name];
    if (!color || used.has(color)) color = LANE_COLORS.find((c) => !used.has(c)) || LANE_COLORS[k % LANE_COLORS.length];
    used.add(color);
    return { ...lane, color };
  });
}

export default function Timeline() {
  const { portfolio } = usePortfolio();
  const sectionRef = useRef(null);
  const listRef = useRef(null);

  const { rows, lanes } = useMemo(() => {
    const ordered = (Array.isArray(portfolio.timeline) ? portfolio.timeline : [])
      .map((item, i) => ({ ...item, _order: item.sort_order ?? i }))
      .sort((a, b) => a._order - b._order)
      .map((item, i) => ({ ...item, version: `v${i}.0.0`, initial: i === 0 }));
    const newestFirst = ordered.reverse();
    return { rows: newestFirst, lanes: buildLanes(newestFirst) };
  }, [portfolio.timeline]);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.fromTo(
        ".timeline-title",
        { y: 30, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.6,
          ease: "power2.out",
          scrollTrigger: { trigger: "#timeline", start: "top 85%", toggleActions: "play none none reverse" },
        }
      );
      gsap.utils.toArray(".changelog-entry").forEach((entry) => {
        gsap.fromTo(
          entry.querySelector(".changelog-body"),
          { x: 16, opacity: 0 },
          {
            x: 0,
            opacity: 1,
            duration: 0.45,
            ease: "power2.out",
            scrollTrigger: { trigger: entry, start: "top 88%", toggleActions: "play none none reverse" },
          }
        );
      });
    }, sectionRef);
    return () => ctx.revert();
  }, [rows]);

  // Easter egg: it's a git log, and you leave a git log with "q" (or by tapping "(END)")
  const quit = () => foundEgg("quit", "You can't quit. This is your life now.");
  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== "q" || e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      const rect = listRef.current?.getBoundingClientRect();
      if (!rect || rect.bottom < 0 || rect.top > window.innerHeight) return;
      quit();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  if (rows.length === 0) return null;

  const laneX = (k) => MAIN_X + (k + 1) * LANE_GAP;
  const graphWidth = MAIN_X * 2 + lanes.length * LANE_GAP;
  const openLanes = lanes.filter((l) => !l.merged);

  return (
    <section id="timeline" ref={sectionRef}>
      <div className="section-header">
        <h2 className="section-title timeline-title">Timeline</h2>
      </div>

      <div className="changelog-layout">
        <aside className="changelog-intro">
          <div className="changelog-tagline">
            <span className="changelog-prompt">$</span> git log --graph
          </div>
          <p className="changelog-sub">Release notes for one human. Newest first; known issues include sleep.</p>
          {lanes.length > 0 && (
            <ul className="changelog-legend" aria-label="Legend">
              <li>
                <span className="legend-line legend-main" aria-hidden="true" /> main: the milestones
              </li>
              {lanes.some((l) => l.merged) && (
                <li>
                  <span className="legend-line legend-merged" aria-hidden="true" /> merged branch
                </li>
              )}
              {lanes.some((l) => !l.merged) && (
                <li>
                  <span className="legend-line legend-branch" aria-hidden="true" /> still running
                </li>
              )}
            </ul>
          )}
        </aside>

        <div>
          <ol className="changelog-list" ref={listRef} style={{ "--g-w": `${graphWidth}px` }}>
            {rows.map((item, i) => {
              const head = i === 0;
              const last = i === rows.length - 1;
              const year = yearOf(item);
              const details = detailsOf(item);
              const checkoutLane = lanes.find((l) => l.origin === i);
              const mergeLanes = lanes.filter((l) => l.merged && l.end === i);
              const mergeLane = mergeLanes.find((l) => l.name === branchList(item)[0]) || mergeLanes[0];
              const detailLaneIdx = mergeLane ? lanes.indexOf(mergeLane) : lanes.findIndex((l) => l.end <= i && i < l.origin);

              return (
                <li key={item.id || item.title} className={`changelog-entry${head ? " is-head" : ""}`}>
                  <div className="changelog-graph" aria-hidden="true">
                    {!head && <span className="g-line g-main g-up" style={{ left: MAIN_X }} />}
                    {!last && <span className="g-line g-main g-down" style={{ left: MAIN_X }} />}

                    {lanes.map((lane, k) => {
                      const x = laneX(k);
                      const lineStyle = lane.merged ? "solid" : "dashed";
                      const style = { left: x, "--lane": lane.color, "--lane-style": lineStyle };
                      const fork = (
                        <span
                          className="g-fork"
                          style={{ left: MAIN_X, width: x - MAIN_X, "--lane": lane.color, "--lane-style": lineStyle }}
                        />
                      );

                      if (i < lane.end || i > lane.origin) return null;
                      if (i === lane.end && i === lane.origin) return null;
                      if (i === lane.end) {
                        return lane.merged ? (
                          <React.Fragment key={lane.name}>
                            {fork}
                            <span className="g-line g-lane g-down" style={style} />
                          </React.Fragment>
                        ) : (
                          <React.Fragment key={lane.name}>
                            <span className="g-lane-head" style={style} />
                            <span className="g-line g-lane g-down" style={style} />
                          </React.Fragment>
                        );
                      }
                      if (i === lane.origin) {
                        return (
                          <React.Fragment key={lane.name}>
                            <span className="g-line g-lane g-up" style={style} />
                            {fork}
                          </React.Fragment>
                        );
                      }
                      return <span key={lane.name} className="g-line g-lane g-full" style={style} />;
                    })}

                    <span className={`g-node${head ? " g-node-head" : ""}`} style={{ left: MAIN_X }} />
                  </div>

                  <div className="changelog-body">
                    <div className="changelog-meta">
                      <span className="cl-pill cl-tag">
                        <FiTag aria-hidden="true" /> {item.version}
                      </span>
                      {head && <span className="cl-pill cl-head">HEAD → main</span>}
                      {head &&
                        openLanes.map((lane) => (
                          <span key={lane.name} className="cl-pill cl-branch" style={{ "--lane": lane.color }}>
                            <FiGitBranch aria-hidden="true" /> {lane.name} · running since {lane.since}
                          </span>
                        ))}
                      {mergeLanes.map((lane) => (
                        <span key={lane.name} className="cl-pill cl-branch" style={{ "--lane": lane.color }}>
                          <FiGitBranch aria-hidden="true" /> merge {lane.name}
                        </span>
                      ))}
                      {checkoutLane && (
                        <span className="cl-pill cl-branch" style={{ "--lane": checkoutLane.color }}>
                          <FiGitBranch aria-hidden="true" /> checkout {checkoutLane.name}
                        </span>
                      )}
                      {item.initial && <span className="cl-pill cl-initial">initial commit</span>}
                      <span className="cl-date">
                        {head && isOngoing(year) ? `${year.replace(/\s*[-–]\s*(present|now)/i, "")} → now` : year}
                      </span>
                    </div>
                    <h3 className="changelog-title">{item.title}</h3>
                    {item.description && <p className="changelog-desc">{item.description}</p>}

                    {details.length > 0 && (
                      <div
                        className={`cl-details${detailLaneIdx === -1 ? " is-inline" : ""}`}
                        style={
                          detailLaneIdx === -1
                            ? undefined
                            : { "--lane": lanes[detailLaneIdx].color, "--lane-x": `${laneX(detailLaneIdx)}px` }
                        }
                      >
                        {details.map((group, g) => (
                          <div key={`${group.label}-${g}`} className="cl-group">
                            {group.label && (
                              <h4 className="cl-group-label">
                                <span className="cl-marker cl-marker-branch" aria-hidden="true">
                                  <FiGitBranch />
                                </span>
                                {group.label}
                              </h4>
                            )}
                            <ul className="cl-group-items">
                              {(group.items || []).map((it, j) => (
                                <li key={j} className="cl-item">
                                  <span className="cl-marker cl-marker-dot" aria-hidden="true" />
                                  {it.lead && <strong>{it.lead}</strong>}
                                  {it.lead && it.text ? ": " : ""}
                                  {it.text}
                                </li>
                              ))}
                            </ul>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>

          <button type="button" className="changelog-end" onClick={quit} title="(press q)">
            (END)
          </button>
        </div>
      </div>
    </section>
  );
}
