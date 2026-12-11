'use client';

import { useEffect, useState } from 'react';
import CandidateCard from '@/components/candidates/CandidateCard';
import BillCard, { detectBillTopic } from '@/components/bills/BillCard';
import LobbyingOverview from '@/components/bills/LobbyingOverview';

// ── National spotlight bills — shown regardless of ZIP ───────────────────────
const SPOTLIGHT_BILLS: Array<{ bill: any; why: string; conflict: string }> = [
  {
    bill: {
      number: '139',
      type: 'HR',
      congress: 119,
      title: 'Sunshine Protection Act of 2025',
      sponsor: 'Rep. Vern Buchanan (R-FL)',
      sponsorName: 'Vern Buchanan',
      sponsorState: 'FL',
      sponsorParty: 'R',
      sponsorChamber: 'H',
      latestAction: 'Passed House 308–117 — now before Senate',
      actionDate: '2026-07-14',
    },
    why: 'Would make daylight saving time permanent nationwide. Passed the House 308–117 on July 14, 2026 with broad bipartisan support and President Trump\'s backing — but the Senate hasn\'t acted and senators are split. Majority Leader John Thune has doubted it can reach the 60 votes needed; Sen. Tom Cotton (R-AR) is the most vocal opponent, and Sen. Rick Scott (R-FL) a leading backer. The clocks fell back on Nov. 1 as usual, and Trump has vowed to keep fighting for year-round daylight time. Passage in the lame-duck session (through about mid-December) is possible but uncertain; otherwise the bill dies with this Congress and would have to be reintroduced in January.',
    conflict: 'Sponsor Rep. Vern Buchanan (R-FL) built a $100M+ fortune owning 15+ auto dealerships across Florida. Car dealerships profit directly from longer evening daylight — consumers browse and test-drive after work. His top career donor industry is real estate (19%+ of career contributions), which benefits from extended evening foot traffic. Energy angle: modern research (NBER 2011, Nature Energy 2018) shows permanent DST increases electricity consumption in hot southern climates like Florida, where longer evenings spike air-conditioning use — meaning utilities that sell more power quietly benefit too.',
  },
  {
    bill: {
      number: '8800',
      type: 'HR',
      congress: 119,
      title: 'National Defense Authorization Act for Fiscal Year 2027',
      sponsor: 'Rep. Mike Rogers (R-AL)',
      sponsorName: 'Mike Rogers',
      sponsorState: 'AL',
      sponsorParty: 'R',
      sponsorChamber: 'H',
      latestAction: 'Compromise text released Dec. 8; no final votes yet',
      actionDate: '2026-12-08',
    },
    why: 'The defense policy bill passed the House on July 22, 2026, but Senate Democrats blocked it from reaching the floor in July over the Iran war and the defense topline (the vote fell 50–46, short of the 60 needed). On Dec. 8, Senate Armed Services Chairman Roger Wicker and ranking member Jack Reed released negotiated compromise text that keeps the Pentagon\'s requested $1.14 trillion topline; neither chamber has voted on it. As of Dec. 11 it is caught in the year-end funding fight: the Senate\'s version of the stopgap spending bill attaches the NDAA and a new farm bill but failed a procedural vote on Dec. 9, while the House passed a plain stopgap (344–74) without it. If nothing passes, the bill dies Jan. 3 and starts over under the new Democratic-controlled Congress. The House bill\'s Section 219 directed the Pentagon to integrate U.S. and Israeli military research and development, and Section 622 expanded intelligence-sharing with Israel; an amendment from Reps. Thomas Massie (R-KY) and Ro Khanna (D-CA) to strip Section 219 was blocked from a floor vote by the Rules Committee. Check the final text for whether those provisions survived.',
    conflict: 'Sponsor Rep. Mike Rogers (R-AL), chairman of the House Armed Services Committee, has taken $22,900 from AIPAC’s PAC and $11,200 from NORPAC over his career (FEC records) — but the bigger money is from defense contractors: $107,500 from Raytheon/RTX, $94,000 from Lockheed Martin, $93,500 from Northrop Grumman, $80,500 from Boeing and $30,000 from L3Harris, the same companies that build the missile-defense and munitions systems this bill’s Israel R&D-integration section would fund. Rogers’ own district includes Huntsville/Redstone Arsenal, Alabama’s missile-defense corridor, giving his home-district industry a direct stake in expanded joint U.S.-Israel weapons development.',
  },
  {
    bill: {
      number: '9716',
      type: 'HR',
      congress: 119,
      title: 'Protecting Rights in Video and Equipment Acquired Discovery (PRIVACY) Act',
      sponsor: 'Rep. Keith Self (R-TX)',
      sponsorName: 'Keith Self',
      sponsorState: 'TX',
      sponsorParty: 'R',
      sponsorChamber: 'H',
      latestAction: 'Referred to Judiciary & Oversight Committees — 6 cosponsors as of Sept. 1',
      actionDate: '2026-09-01',
    },
    why: 'Introduced July 15, 2026 by Rep. Keith Self (R-TX), with Reps. Eli Crane (R-AZ) and Andrew Clyde (R-GA) as original cosponsors; Reps. Eric Burlison (R-MO), Russ Fulcher (R-ID), Nick Begich (R-AK) and Michael Cloud (R-TX) have since signed on. Would require federal agencies to get a warrant before querying local police surveillance networks — including Flock Safety’s automated license-plate readers, now deployed by 5,000+ agencies in 49 states — caps data retention at 30 days, and bars federal funds from buying the systems. Referred to Judiciary and Oversight; no committee vote yet.',
    conflict: 'Flock Safety, the company this bill would rein in, has spent $1.5M+ on federal lobbying since Q4 2024 across five D.C. firms (Mercury Public Affairs, BGR Government Affairs, Cornerstone Government Affairs, Carlough Solutions, Modern Fortis) lobbying the House, Senate and White House on “homeland security” issues (Senate LDA filings). One of its lobbyists, Erskine Wells of BGR, previously served as Deputy Chief of Staff and Legislative Assistant to Sen. Roger Wicker (R-MS) — now chairman of the Senate Armed Services Committee. A similar bipartisan effort to restrict police license-plate-reader programs (the Perry–García Highway Bill amendment) was blocked at committee markup in May 2026 as this lobbying campaign ramped up. The bill still has had no committee vote, but rivals have piled in: the Ban Flock Act (Sens. Sanders and Merkley, Rep. Ocasio-Cortez, Oct. 2) would bar the federal government from using plate readers and cut grants to local agencies that use them; the End Flock Abuse Act (H.R. 11202, Rep. Everton Blair, D-GA, Dec. 3) would require a warrant for federal access; Reps. Scott Peters (D-CA) and Lauren Boebert (R-CO) proposed a 10-year prison term and $100,000 minimum fine for misuse; and Rep. Massie\'s Flock-Off Act and the Krishnamoorthi–Cloud No FLOCK Act are also pending. All of these die on Jan. 3 unless they move before this Congress ends.',
  },
  {
    bill: {
      number: '3633',
      type: 'HR',
      congress: 119,
      title: 'Digital Asset Market Clarity Act of 2025 (CLARITY Act)',
      sponsor: 'Rep. French Hill (R-AR)',
      sponsorName: 'French Hill',
      sponsorState: 'AR',
      sponsorParty: 'R',
      sponsorChamber: 'H',
      latestAction: 'Passed House 294–134 — Senate cloture vote FAILED 49–50 on Sept. 15, 2026',
      actionDate: '2026-09-15',
    },
    why: 'Would have written the first comprehensive federal rulebook for crypto markets, making the CFTC the primary regulator of crypto exchanges and brokers. It passed the House 294–134 in 2025, but the Senate cloture vote failed 49–50 on Sept. 15 — a stunning defeat the crypto industry hadn\'t expected. Republican leaders added new ethics restrictions on officials\' crypto holdings just two days before the vote to win over Democrats, but it wasn\'t enough — every Democrat voted no, leaving the bill 11 votes short. The bill\'s core market-structure framework wasn\'t the sticking point; the unresolved ethics language was. The bill sits on the Senate calendar with a motion to reconsider pending and no floor time scheduled; forecasters gave it only low-single-digit odds of becoming law this year (Polymarket about 3% in early November), and no reports show it riding on the year-end spending or defense bills. It expires Jan. 3 and would have to be reintroduced under the new Democratic-controlled Congress. Meanwhile the SEC and CFTC began writing crypto rules on their own within days — rules a future administration could reverse.',
    conflict: 'President Trump personally profits from crypto: his July 2026 financial disclosure logged roughly $1.4B in crypto income for 2025, mostly from his family\'s World Liberty Financial venture and his memecoin. The CLARITY Act\'s ethics section nominally bars the President, VP and senior officials from "issuing" or "sponsoring" new crypto products while in office — but it explicitly grandfathers in preexisting ventures like World Liberty Financial to keep minting and selling under Trump\'s name, and the whole ethics provision sunsets in January 2029. Separately, Trump-appointed regulators approved World Liberty Financial\'s bid to become a chartered bank in August 2026, a move Sen. Elizabeth Warren and watchdogs called "a brazen act of self-dealing." Sponsor Rep. French Hill chairs the House Financial Services Committee, which oversees the crypto industry the bill would newly regulate. This conflict is exactly what sank the bill on Sept. 15 — Democrats held out for stronger limits on presidential crypto profiteering than Republicans were willing to write in.',
  },
  {
    bill: {
      number: '7567',
      type: 'HR',
      congress: 119,
      title: 'Farm, Food, and National Security Act of 2026 (Farm Bill)',
      sponsor: 'Rep. Glenn Thompson (R-PA)',
      sponsorName: 'Glenn Thompson',
      sponsorState: 'PA',
      sponsorParty: 'R',
      sponsorChamber: 'H',
      latestAction: 'Bipartisan House–Senate deal released Dec. 6; floor votes pending',
      actionDate: '2026-12-06',
    },
    why: 'The five-year farm bill — crop subsidies, crop insurance, SNAP (food stamps), and pesticide and animal-welfare rules — is overdue: the last extension expired Sept. 30. On Dec. 6, House and Senate Agriculture leaders (Chairmen Glenn Thompson and John Boozman, with their Democratic counterparts) released a bipartisan deal: a two-year delay of the new state SNAP cost-share requirement (pushing it to fiscal 2030), nationwide year-round E15 gasoline, and no Proposition 12 override. House hard-liners and Sen. Mike Lee oppose the SNAP delay. As of Dec. 11 it is tied up in the funding fight: the Senate\'s stopgap bill attaches the new farm bill but failed a procedural vote on Dec. 9, while the House stopgap carries only a one-year extension of the current farm bill. If nothing passes by Jan. 3, the bill starts over.',
    conflict: 'The deal pushes back the EPA\'s deadline for finishing safety reviews of hundreds of older pesticides — including glyphosate, the active ingredient in Roundup — from October 2026 to October 2031; the National Farmers Union and MAHA-aligned Republicans such as Rep. Anna Paulina Luna object. Reports conflict on whether the deal keeps federal preemption of state pesticide-warning labels (Sen. Boozman and Politico say it fell out; one trade outlet says it is affirmed), and a House liability shield protecting pesticide makers from lawsuits was reportedly stripped after a MAHA-led revolt. The deal also drops the Prop 12 override that the National Pork Producers Council wanted; the group says it is "dismayed." Chairman Thompson topped Farm Policy News\'s list of agriculture and rural PAC recipients in 2024 with about $158,000, and one of every seven PAC dollars he raised in early 2023 came from first-time donors after he became chair (Pittsburgh Post-Gazette); crop insurers\' PAC (American Association of Crop Insurers) is among his donors at $38,500. Agribusiness spent $195M lobbying Congress in 2025 (OpenSecrets), led by the Farm Bureau ($10M), Cargill ($7M) and ADM ($6M).',
  },
];

function SpotlightEntry({ item }: { item: typeof SPOTLIGHT_BILLS[0] }) {
  return (
    <div className="mb-5 border-2 border-amber rounded overflow-hidden shadow-sm">
      <div className="bg-amber/10 border-b border-amber px-4 py-3">
        <div className="text-[11px] tracking-[2px] uppercase text-amber font-semibold mb-1">📌 Why Follow the Dough is watching</div>
        <p className="text-[13px] text-brown leading-snug">{item.why}</p>
      </div>
      <div className="bg-red-50 border-b border-red-200 px-4 py-3">
        <div className="text-[11px] tracking-[2px] uppercase text-ftdred font-semibold mb-1">⚠️ Potential conflicts of interest</div>
        <p className="text-[13px] text-red-800 leading-snug">{item.conflict}</p>
      </div>
      <BillCard bill={item.bill} />
    </div>
  );
}

const TOPIC_FILTERS = [
  { label: 'All',                   emoji: '📋' },
  { label: 'Healthcare & Pharma',   emoji: '🏥' },
  { label: 'Defense & Military',    emoji: '🛡️' },
  { label: 'Finance & Banking',     emoji: '🏦' },
  { label: 'Energy & Climate',      emoji: '🛢️' },
  { label: 'Technology',            emoji: '💻' },
  { label: 'Housing & Real Estate', emoji: '🏘️' },
  { label: 'Education',             emoji: '🎓' },
  { label: 'Agriculture',           emoji: '🌾' },
  { label: 'Immigration',           emoji: '🌎' },
  { label: 'Foreign Policy',        emoji: '🌐' },
  { label: 'Environment',           emoji: '🌿' },
  { label: 'Civil Liberties',       emoji: '🗽' },
];

function FlowCard({ title, sub, icon, accentColor = '#c9a84c', children, defaultOpen = false }: {
  title: string; sub?: string; icon?: string; accentColor?: string;
  children: React.ReactNode; defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="bg-white border border-lb border-l-4 mb-3" style={{ borderLeftColor: accentColor }}>
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between px-4 py-3 text-left hover:bg-lb/50 transition-colors"
      >
        <div className="flex items-center gap-3 min-w-0">
          {icon && <span className="text-xl shrink-0">{icon}</span>}
          <div className="min-w-0">
            <div className="font-display text-[15px] tracking-wide text-brown">{title}</div>
            {sub && <div className="text-[12px] text-mid mt-0.5">{sub}</div>}
          </div>
        </div>
        <span className="text-[11px] text-amber font-mono shrink-0 ml-3">{open ? '▲ hide' : '▼ show'}</span>
      </button>
      {open && <div className="border-t border-lb">{children}</div>}
    </div>
  );
}

// Compact card for the representative grid — matches mockup style
function RepCard({ office, name, party, raised, accentColor, isSelected, onClick }: {
  office: string; name: string; party: string; raised: number;
  accentColor: string; isSelected: boolean; onClick: () => void;
}) {
  const fmt = (n: number) => n >= 1e6 ? `$${(n / 1e6).toFixed(1)}M` : n > 0 ? `$${Math.round(n / 1000)}K` : '—';
  const partyColor = party === 'DEM' ? 'bg-blue-100 text-ftdblue' : party === 'REP' ? 'bg-red-100 text-ftdred' : 'bg-lb text-mid';
  const partyName  = party === 'DEM' ? 'Dem' : party === 'REP' ? 'Rep' : party || '?';
  return (
    <button
      onClick={onClick}
      className={`w-full text-left bg-white border border-lb border-l-4 p-3 transition-all hover:shadow-md ${isSelected ? 'ring-2 ring-amber/60' : ''}`}
      style={{ borderLeftColor: accentColor }}
    >
      <div className="text-[10px] tracking-[2px] uppercase text-mid mb-1">{office}</div>
      <div className="font-display text-[14px] text-brown leading-tight mb-1">{name}</div>
      <div className="flex items-center justify-between gap-1">
        <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${partyColor}`}>{partyName}</span>
        <span className="font-display text-[13px] text-amber">{fmt(raised)}</span>
      </div>
      <div className="text-[10px] text-amber/70 mt-1.5 text-right">{isSelected ? '▲ hide' : '▼ tap to see funding'}</div>
    </button>
  );
}

function TierLabel({ num, label }: { num: number; label: string }) {
  return (
    <div className="flex items-center gap-3 mb-4 mt-2">
      <div className="bg-brown text-gold text-[11px] tracking-[3px] uppercase px-3 py-1.5 border border-amber/50 whitespace-nowrap shrink-0">
        {num} · {label}
      </div>
      <div className="flex-1 h-px bg-gradient-to-r from-amber/30 to-transparent" />
    </div>
  );
}

function FlowArrow() {
  return (
    <div className="flex flex-col items-center my-4">
      <div className="w-px h-5 bg-amber/30" />
      <span className="text-amber/50 text-[10px] leading-none">▼</span>
    </div>
  );
}

function partyLabel(party: string) {
  if (party === 'DEM') return 'Democrat';
  if (party === 'REP') return 'Republican';
  return party || 'Unaffiliated';
}

export default function FederalTab({ zip, state, stateName }: { zip: string; state: string; stateName: string }) {
  // Candidates
  const [candData, setCandData]       = useState<any>(null);
  const [candLoading, setCandLoading] = useState(true);
  const [candError, setCandError]     = useState('');
  const [selectedRepId, setSelectedRepId] = useState<string | null>(null);

  // Bills
  const [filter, setFilter]               = useState('All');
  const [browseData, setBrowseData]       = useState<any>(null);
  const [browseLoading, setBrowseLoading] = useState(true);
  const [browseError, setBrowseError]     = useState('');
  const [repsData, setRepsData]           = useState<any>(null);
  const [repsLoading, setRepsLoading]     = useState(false);
  const [repsError, setRepsError]         = useState('');
  const [repsFetched, setRepsFetched]     = useState(false);

  useEffect(() => {
    fetch(`/api/candidates?state=${state}&zip=${zip}`)
      .then(r => r.json())
      .then(json => { if (json.error) throw new Error(json.error); setCandData(json); })
      .catch((e: any) => setCandError(e.message))
      .finally(() => setCandLoading(false));

    fetch('/api/bills/topics')
      .then(r => r.json())
      .then(json => { if (json.error) throw new Error(json.error); setBrowseData(json); })
      .catch((e: any) => setBrowseError(e.message))
      .finally(() => setBrowseLoading(false));
  }, [zip, state]);

  function handleFilterChange(label: string) {
    setFilter(label);
    if (label === 'From My Reps' && !repsFetched) {
      setRepsFetched(true);
      setRepsLoading(true);
      fetch(`/api/bills?state=${state}&stateName=${encodeURIComponent(stateName)}`)
        .then(r => r.json())
        .then(json => { if (json.error) throw new Error(json.error); setRepsData(json); })
        .catch((e: any) => setRepsError(e.message))
        .finally(() => setRepsLoading(false));
    }
  }

  const houseCands  = (candData?.candidates || []).filter((d: any) => d.c?.office === 'H');
  const senateCands = (candData?.candidates || []).filter((d: any) => d.c?.office === 'S');

  // Minimum receipts a challenger must have raised to appear (filters out $0 ghost filers)
  const CHALLENGER_MIN = 50_000;

  // House: top candidate by receipts (the winner/leading candidate, regardless of incumbent status)
  const houseLeaders     = houseCands.slice(0, 1);
  const houseLeaderIds   = new Set(houseLeaders.map((d: any) => d.c?.candidate_id));
  const houseChallengers = houseCands.filter((d: any) =>
    !houseLeaderIds.has(d.c?.candidate_id) && (d.t?.receipts ?? 0) >= CHALLENGER_MIN
  );

  // Senate: show one senator per seat — pick the top-funded candidate from each distinct _senCycle.
  // US senators serve staggered 6-year terms so we query year, year-2, AND year-4.
  // e.g. CA 2026: Schiff (_senCycle=2024), Padilla (_senCycle=2022) → both senators shown.
  const electionYear = candData?.electionYear || 2024;
  const senCycleGroups = new Map<number, any>();
  for (const d of senateCands) {
    const cycle = d.c?._senCycle as number;
    if (cycle !== undefined && !senCycleGroups.has(cycle)) senCycleGroups.set(cycle, d);
  }
  const senateLeaders  = Array.from(senCycleGroups.values()).slice(0, 2);
  const senateLeaderIds   = new Set(senateLeaders.map((d: any) => d.c?.candidate_id));

  // Senate challengers: only current-cycle filers (actual 2026 candidates, not prior-cycle holdovers)
  // with meaningful fundraising — excludes Porter/Garvey (2024 cycle) and $0 filers
  const senateChallengers = senateCands.filter((d: any) =>
    !senateLeaderIds.has(d.c?.candidate_id) &&
    d.c?._senCycle === electionYear &&
    (d.t?.receipts ?? 0) >= CHALLENGER_MIN
  );

  const isReps        = filter === 'From My Reps';
  const browseBills   = browseData?.bills ?? [] as any[];
  const repsBills     = repsData?.bills ?? [] as any[];
  const activeBills   = isReps ? repsBills : browseBills;
  const filteredBills = (filter === 'All' || isReps)
    ? activeBills
    : activeBills.filter((b: any) => detectBillTopic(b.title ?? '')?.label === filter);

  const allChips = [
    { label: 'All', emoji: '📋' },
    { label: 'From My Reps', emoji: '📍' },
    ...TOPIC_FILTERS.filter(t => t.label !== 'All'),
  ];

  const billsLoading = isReps ? repsLoading : browseLoading;
  const billsError   = isReps ? repsError   : browseError;

  return (
    <div>
      {/* Meta bar */}
      <div className="bg-brown text-gold text-[12px] tracking-[3px] uppercase px-4 py-2 flex justify-between items-center flex-wrap gap-1">
        <span>ZIP <span className="font-display text-sm tracking-widest text-cream">{zip}</span> · {stateName}</span>
        <span className={`font-display text-sm ${candData?.usingFallback ? 'text-amber' : 'text-gold'}`}>
          {candData?.electionYear || 2026} Federal
        </span>
      </div>

      <div className="max-w-2xl mx-auto px-4 py-4">

        {/* Post-election notice */}
        <div className="bg-lb border border-amber/40 border-l-4 border-l-amber p-3 mb-4 text-[13px] leading-relaxed text-brown">
          <strong className="font-display text-[15px] tracking-wider block mb-1">🗳️ The Nov. 3, 2026 election is over</strong>
          Winners are sworn in Jan. 3, 2027 — until then, the members below are still in office. Funding shown is from the 2026 cycle;
          see your state&apos;s official results for who won.
        </div>

        {/* Fallback banner */}
        {candData?.usingFallback && (
          <div className="bg-yellow-50 border border-yellow-300 border-l-4 border-l-amber p-3 mb-4 text-[13px] leading-relaxed text-brown">
            <strong className="font-display text-[15px] tracking-wider block mb-1">📅 Showing 2024 Fundraising Data</strong>
            It&apos;s early in the 2026 cycle. These representatives are still in office and these donors still have influence.
            The app will switch to 2026 live data as candidates begin filing.
          </div>
        )}

        {/* ── TIER 1: Your Representatives ── */}
        <TierLabel num={1} label="Your Federal Representatives" />

        {candLoading ? (
          <div className="py-8 text-center">
            <div className="w-6 h-6 border-[3px] border-amber/20 border-t-amber rounded-full animate-spin mx-auto mb-2" />
            <div className="text-[12px] text-mid tracking-widest uppercase">Loading representatives…</div>
          </div>
        ) : candError ? (
          <div className="bg-red-50 border border-ftdred p-3 text-red-800 text-[13px] mb-4">⚠ {candError}</div>
        ) : (
          <>
            {/* ── Currently serving: compact grid ── */}
            {(houseLeaders.length > 0 || senateLeaders.length > 0) && (
              <>
                {/* Rep grid: senators + house rep side by side */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mb-3">
                  {senateLeaders.map((d: any, i: number) => {
                    const id = d.c?.candidate_id || `sl-${i}`;
                    return (
                      <RepCard
                        key={id}
                        office="U.S. Senator"
                        name={d.c?.name || ''}
                        party={d.c?.party || ''}
                        raised={d.t?.receipts ?? 0}
                        accentColor="#1565c0"
                        isSelected={selectedRepId === id}
                        onClick={() => setSelectedRepId(selectedRepId === id ? null : id)}
                      />
                    );
                  })}
                  {houseLeaders.map((d: any, i: number) => {
                    const id = d.c?.candidate_id || `hl-${i}`;
                    return (
                      <RepCard
                        key={id}
                        office={`House Rep · District ${candData?.district || '?'}`}
                        name={d.c?.name || ''}
                        party={d.c?.party || ''}
                        raised={d.t?.receipts ?? 0}
                        accentColor="#c9a84c"
                        isSelected={selectedRepId === id}
                        onClick={() => setSelectedRepId(selectedRepId === id ? null : id)}
                      />
                    );
                  })}
                </div>

                {/* Expanded panel — shows full CandidateCard for selected rep */}
                {selectedRepId && (() => {
                  const allReps = [...senateCands, ...houseCands];
                  const selected = allReps.find((d: any) => d.c?.candidate_id === selectedRepId);
                  if (!selected) return null;
                  return (
                    <div className="mb-4 border border-amber/30 rounded overflow-hidden">
                      <CandidateCard data={selected} electionYear={candData?.electionYear || 2024} />
                    </div>
                  );
                })()}
              </>
            )}

            {/* No currently-serving found */}
            {houseLeaders.length === 0 && senateLeaders.length === 0 && (
              <div className="text-center py-6 bg-lb border border-amber/40 rounded mb-4">
                <div className="font-display text-xl text-amber mb-1">No FEC Filings Found</div>
                <p className="text-[13px] text-mid px-4">
                  No candidates found for {stateName}. Try a different ZIP or check{' '}
                  <a href={`https://www.fec.gov/data/candidates/?state=${state}`}
                    target="_blank" rel="noopener noreferrer" className="text-amber underline">FEC.gov</a>.
                </p>
              </div>
            )}

            {/* Challengers — only show when using live 2026 data */}
            {candData?.usingFallback ? (
              <div className="bg-lb border border-amber/30 rounded px-4 py-3 text-[13px] text-mid">
                <strong className="text-brown block mb-1">2026 challengers not yet filed</strong>
                It&apos;s early in the cycle — no challengers have registered significant fundraising with
                the FEC yet. Check back closer to the 2026 election, or see who has filed so far:
                <a
                  href={`https://www.fec.gov/data/candidates/?state=${state}&election_year=2026`}
                  target="_blank" rel="noopener noreferrer"
                  className="text-amber underline block mt-1.5">
                  View 2026 {stateName} candidates on FEC.gov ↗
                </a>
              </div>
            ) : (houseChallengers.length > 0 || senateChallengers.length > 0) && (
              <>
                <div className="flex items-center gap-3 my-3">
                  <div className="flex-1 h-px bg-lb" />
                  <span className="text-[10px] tracking-[2px] uppercase text-mid shrink-0">2026 challengers (election held Nov 3)</span>
                  <div className="flex-1 h-px bg-lb" />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-3">
                  {[...houseChallengers, ...senateChallengers].map((d: any, i: number) => {
                    const id = d.c?.candidate_id || `ch-${i}`;
                    const isSen = d.c?.office === 'S';
                    return (
                      <RepCard
                        key={id}
                        office={isSen ? 'Senate Challenger' : `House Challenger · District ${candData?.district || '?'}`}
                        name={d.c?.name || ''}
                        party={d.c?.party || ''}
                        raised={d.t?.receipts ?? 0}
                        accentColor="#9e9e9e"
                        isSelected={selectedRepId === id}
                        onClick={() => setSelectedRepId(selectedRepId === id ? null : id)}
                      />
                    );
                  })}
                </div>
                {selectedRepId && (() => {
                  const challengers = [...houseChallengers, ...senateChallengers];
                  const selected = challengers.find((d: any) => d.c?.candidate_id === selectedRepId);
                  if (!selected) return null;
                  return (
                    <div className="mb-4 border border-lb rounded overflow-hidden">
                      <CandidateCard data={selected} electionYear={candData?.electionYear || 2024} />
                    </div>
                  );
                })()}
              </>
            )}
          </>
        )}

        <div className="text-center mt-1 mb-2">
          <a href={`https://www.fec.gov/data/candidates/?state=${state}&election_year=2026`}
            target="_blank" rel="noopener noreferrer"
            className="text-[11px] tracking-[3px] uppercase text-amber">
            All {stateName} 2026 candidates on FEC.gov ↗
          </a>
        </div>

        <FlowArrow />

        {/* ── TIER 2: Lobbying ── */}
        <TierLabel num={2} label="Who's Lobbying Congress?" />

        <LobbyingOverview embedded={true} />

        <FlowArrow />

        {/* ── TIER 3: Federal Bills ── */}
        <TierLabel num={3} label="Federal Bills Before Congress" />

        {/* National Spotlight */}
        {SPOTLIGHT_BILLS.length > 0 && (
          <div className="mb-5">
            <div className="flex items-center gap-3 mb-2">
              <h2 className="font-display text-[15px] tracking-[3px] text-brown">🔦 National Spotlight</h2>
              <span className="text-[11px] px-2 py-0.5 rounded-full bg-amber text-ink font-semibold">{SPOTLIGHT_BILLS.length}</span>
              <div className="flex-1 h-px bg-gradient-to-r from-amber to-transparent" />
            </div>
            <p className="text-[12px] text-mid mb-3">High-profile bills worth tracking — shown regardless of your ZIP code.</p>
            {SPOTLIGHT_BILLS.map((item, i) => (
              <SpotlightEntry key={i} item={item} />
            ))}
          </div>
        )}

        {/* Topic chips */}
        <div className="mb-4">
          <div className="text-[12px] tracking-[3px] uppercase text-mid mb-2">Filter by topic:</div>
          <div className="flex gap-1.5 flex-wrap">
            {allChips.map(t => {
              const isActive   = filter === t.label;
              const isRepsChip = t.label === 'From My Reps';
              return (
                <button
                  key={t.label}
                  onClick={() => handleFilterChange(t.label)}
                  className={`text-[13px] px-2.5 py-1 rounded-full border transition-colors ${
                    isActive
                      ? isRepsChip
                        ? 'bg-ftdgreen text-white border-ftdgreen font-semibold'
                        : 'bg-amber text-ink border-amber font-semibold'
                      : 'bg-white border-lb text-mid hover:border-amber/60'
                  }`}
                >
                  {t.emoji} {t.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Bills header */}
        <div className="flex items-center gap-3 mb-4">
          <h2 className="font-display text-[17px] tracking-[3px] text-brown">
            {filter === 'All'  ? 'All Federal Bills'
              : isReps         ? `Bills from ${stateName} Members`
              :                  `${filter} Bills`}
          </h2>
          {!billsLoading && (
            <span className={`text-[12px] tracking-widest px-2 py-0.5 rounded-full ${isReps ? 'bg-ftdgreen text-white' : 'bg-amber text-ink'}`}>
              {filteredBills.length}
            </span>
          )}
          <div className={`flex-1 h-px bg-gradient-to-r ${isReps ? 'from-ftdgreen' : 'from-amber'} to-transparent`} />
        </div>

        {billsLoading ? (
          <div className="flex flex-col items-center py-10 text-center">
            <div className={`w-6 h-6 border-[3px] rounded-full animate-spin mb-3 ${isReps ? 'border-ftdgreen/20 border-t-ftdgreen' : 'border-amber/20 border-t-amber'}`} />
            <div className={`font-display text-xl ${isReps ? 'text-ftdgreen' : 'text-amber'}`}>
              {isReps ? `Loading ${stateName} Bills…` : 'Loading Bills…'}
            </div>
          </div>
        ) : billsError ? (
          <div className="bg-red-50 border border-ftdred p-3 text-red-800 text-[13px] mb-4">⚠ {billsError}</div>
        ) : isReps && repsData?.noStateMembers ? (
          <div className="bg-lb border border-amber/40 rounded px-4 py-3 text-[13px] text-brown">
            <strong className="block mb-1">Congress API returned no {stateName} members</strong>
            <p className="text-mid mb-2">
              The free demo API key doesn&apos;t support state filtering reliably. To see real bills from your representatives, add a free personal key from{' '}
              <a href="https://api.congress.gov/sign-up/" target="_blank" rel="noopener noreferrer" className="text-amber underline">api.congress.gov/sign-up</a>
              {' '}and set <code className="bg-white/60 px-1 rounded">CONGRESS_API_KEY</code> in your Vercel environment variables.
            </p>
            <a href={`https://www.congress.gov/members?q=%7B%22congress%22%3A%22119%22%2C%22state%22%3A%22${state}%22%7D`}
              target="_blank" rel="noopener noreferrer"
              className="text-[12px] text-ftdgreen underline">
              Browse {stateName} members on Congress.gov ↗
            </a>
          </div>
        ) : filteredBills.length === 0 ? (
          <div className="text-center py-8 text-mid text-[13px] font-mono">
            No {filter === 'From My Reps' ? stateName : filter} bills found.
            <button onClick={() => setFilter('All')} className="block mx-auto mt-2 text-amber underline">
              Show all bills
            </button>
          </div>
        ) : (
          filteredBills.map((bill: any, i: number) => <BillCard key={i} bill={bill} />)
        )}

        {!billsLoading && (
          <div className="text-center mt-4 mb-2">
            {isReps ? (
              <a href={`https://www.congress.gov/members?q=%7B%22congress%22%3A%22119%22%2C%22state%22%3A%22${state}%22%7D`}
                target="_blank" rel="noopener noreferrer"
                className="text-[12px] tracking-[3px] uppercase text-ftdgreen">
                All {stateName} members on Congress.gov ↗
              </a>
            ) : (
              <a href="https://www.congress.gov/browse/bills/119th-congress"
                target="_blank" rel="noopener noreferrer"
                className="text-[12px] tracking-[3px] uppercase text-amber">
                Browse all 119th Congress bills ↗
              </a>
            )}
          </div>
        )}


      </div>
    </div>
  );
}
