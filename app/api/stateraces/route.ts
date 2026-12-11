import { NextRequest, NextResponse } from 'next/server';
import { unstable_cache } from 'next/cache';

// ── Which states have governor races in 2026 ─────────────────────────────────
const GOV_STATES_2026 = [
  'AL','AK','AZ','AR','CA','CO','CT','FL','GA','HI',
  'ID','IL','IA','KS','ME','MD','MA','MI','MN','NE',
  'NV','NH','NM','NY','OH','OK','OR','PA','RI',
  'SC','SD','TN','TX','VT','WI','WY',
];

// ── Senate seats up in 2026 (Class 2 + FL and OH special elections) ──────────
const SENATE_STATES_2026 = [
  'AL','AK','AR','CO','DE','FL','GA','ID','IL','IA',
  'KS','KY','LA','ME','MA','MI','MN','MS','MT','NE',
  'NH','NJ','NM','NC','OH','OK','OR','RI','SC','SD',
  'TN','TX','VA','WV','WY',
];

// ── Hardcoded known 2026 governor candidates ──────────────────────────────────
// Updated as of Dec 11 2026 (post-election check). FTM API is unreliable so this is our primary source.
// financeUrl = state campaign finance database
const KNOWN_GOV_CANDIDATES: Record<string, Array<{
  name: string; party: string; title?: string;
  raisedFmt?: string; financeUrl?: string; note?: string;
  won?: boolean;   // true = winner of the Nov 3 2026 general election
  donorProfile?: string;
  topDonors?: Array<{ name: string; amount?: number; type: 'individual' | 'pac' | 'corp' | 'note'; note?: string }>;
  calAccessUrl?: string;
}>> = {
  // Source: Cal-Access (CA SOS), CalMatters, ABC7, NPR — updated July 7 2026
  // ✅ June 2 primary complete — Becerra (D) and Hilton (R) advance to November general
  CA: [
    // ── GENERAL ELECTION CONTESTANTS ──
    {
      name: 'Xavier Becerra', party: 'Democrat',
      title: 'Former U.S. Secretary of HHS / Former CA AG',
      note: '🏆 ELECTED Nov 3 — Democrats hold the seat (Newsom term-limited). Won the June primary with 26.7% despite being outspent 70-to-1 by Steyer.',
      won: true,
      raisedFmt: '$2.9M',
      donorProfile: 'Backed by healthcare, labor, and 500+ Swalwell donors who switched after Swalwell dropped out. Won despite being outspent 70-to-1 by Steyer.',
      calAccessUrl: 'https://cal-access.sos.ca.gov/Campaign/Candidates/list.aspx?search=becerra',
      topDonors: [
        { name: 'DaVita (dialysis company)',                        type: 'corp', note: 'Switched from Swalwell after dropout' },
        { name: 'California Medical Association PAC',               type: 'pac',  note: 'Major Swalwell backer now supporting Becerra' },
        { name: 'California Professional Firefighters PAC',         type: 'pac',  note: 'Switched to Becerra after Swalwell dropped out' },
        { name: 'Chevron',                                          type: 'corp' },
        { name: '500+ Swalwell donors (redirected to Becerra)',     type: 'note' },
      ],
    },
    {
      name: 'Steve Hilton', party: 'Republican',
      title: 'Former Fox News Host',
      note: 'Lost Nov 3 to Becerra — advanced from the June primary with 26.4%',
      raisedFmt: '$7.1M',
      donorProfile: 'Broad grassroots conservative base — 30,000+ small-dollar donors via his national TV & podcast profile. Significant out-of-state donations. Self-funded ~$200K.',
      calAccessUrl: 'https://cal-access.sos.ca.gov/Campaign/Candidates/list.aspx?search=hilton',
      topDonors: [
        { name: '30,000+ small-dollar donors (national conservative base)', type: 'note', note: 'Largest individual donor count among Republican candidates' },
        { name: 'Steve Hilton (self)',                                       type: 'individual', amount: 200000, note: 'Self-funded contribution' },
        { name: 'Lighthouse Worldwide Solutions Inc.',                       type: 'corp', note: 'Notable out-of-state company donor' },
        { name: 'Out-of-state conservative donor networks',                  type: 'note', note: 'National media profile drives donations from across the US' },
      ],
    },
    // ── DID NOT ADVANCE — June 2 primary ──
    {
      name: 'Tom Steyer', party: 'Democrat',
      title: 'Businessman / Former Presidential Candidate',
      note: 'Did not advance — June 2 primary',
      raisedFmt: '$213M (self-funded)',
      donorProfile: 'Spent $213M of his own money — the largest self-funded gubernatorial campaign in CA history — and still did not make the top two. The biggest money-vs-votes upset in the race.',
      calAccessUrl: 'https://cal-access.sos.ca.gov/Campaign/Candidates/list.aspx?search=steyer',
    },
    {
      name: 'Matt Mahan', party: 'Democrat',
      title: 'Mayor of San Jose',
      note: 'Did not advance — June 2 primary',
      raisedFmt: '$12.7M',
      donorProfile: 'Silicon Valley tech billionaires & venture capitalists — Roblox CEO, Google co-founder, Palantir co-founder, YCombinator, LinkedIn.',
      calAccessUrl: 'https://cal-access.sos.ca.gov/Campaign/Candidates/list.aspx?search=mahan',
      topDonors: [
        { name: 'David & Jan Baszucki (Roblox CEO)',     amount: 156800, type: 'individual' },
        { name: 'Govern for California PAC (VC / tech)', amount: 300000, type: 'pac' },
        { name: 'Sergey Brin (Google co-founder)',       amount: 78400,  type: 'individual' },
        { name: 'Joe Lonsdale (Palantir co-founder)',    amount: 78400,  type: 'individual' },
        { name: 'Garry Tan (YCombinator CEO)',           amount: 78400,  type: 'individual' },
        { name: 'Michael Moritz (Sequoia Capital)',      amount: 78400,  type: 'individual' },
        { name: 'Reid Hoffman (LinkedIn co-founder)',    amount: 39200,  type: 'individual' },
      ],
    },
    {
      name: 'Antonio Villaraigosa', party: 'Democrat',
      title: 'Former Mayor of Los Angeles',
      note: 'Did not advance — June 2 primary', raisedFmt: '$7.0M',
      calAccessUrl: 'https://cal-access.sos.ca.gov/Campaign/Candidates/list.aspx?search=villaraigosa',
    },
    {
      name: 'Katie Porter', party: 'Democrat',
      title: 'Former U.S. Representative (CA-47)',
      note: 'Did not advance — June 2 primary', raisedFmt: '$6.2M',
      calAccessUrl: 'https://cal-access.sos.ca.gov/Campaign/Candidates/list.aspx?search=porter',
    },
    {
      name: 'Chad Bianco', party: 'Republican',
      title: 'Riverside County Sheriff',
      note: 'Did not advance — June 2 primary', raisedFmt: '$4.4M',
      calAccessUrl: 'https://cal-access.sos.ca.gov/Campaign/Candidates/list.aspx?search=bianco',
    },
    { name: 'Betty Yee',      party: 'Democrat', title: 'Former CA State Controller',                     note: 'Did not advance — June 2 primary', raisedFmt: '$1.9M' },
    { name: 'Tony Thurmond',  party: 'Democrat', title: 'State Superintendent of Public Instruction',     note: 'Did not advance — June 2 primary', raisedFmt: '$1.6M' },
    { name: 'Eric Swalwell',  party: 'Democrat', title: 'U.S. Representative (CA-14)',                    note: 'Dropped out' },
  ],
  TX: [
    { name: 'Greg Abbott',     party: 'Republican', title: 'Incumbent Governor',                   note: 'Lost Nov 3 — was seeking a 4th term' },
    { name: 'Gina Hinojosa',   party: 'Democrat',   title: 'State Representative',                 note: '🏆 ELECTED Nov 3 — defeated three-term Gov. Greg Abbott; flips the seat from Republican to Democratic', won: true },
  ],
  FL: [
    { name: 'Ron DeSantis',   party: 'Republican', title: 'Incumbent Governor',                    note: 'Term-limited — open race' },
    { name: 'Byron Donalds',  party: 'Republican', title: 'U.S. Representative (FL-19)',           note: '🏆 ELECTED Nov 3 (AP call; narrow margin, roughly 1–2 points) — Trump-endorsed; Florida\'s first Black governor. Republicans hold the seat.', won: true },
    { name: 'David Jolly',    party: 'Democrat',   title: 'Former U.S. Representative',            note: 'Lost Nov 3 — narrowly' },
    { name: 'Jay Collins',    party: 'Republican', title: 'Lt. Governor / Former Army Green Beret', note: 'Lost Aug 18 GOP primary to Donalds' },
    { name: 'Paul Renner',    party: 'Republican', title: 'Former FL House Speaker',               note: 'Lost Aug 18 GOP primary to Donalds' },
  ],
  NY: [
    { name: 'Kathy Hochul',     party: 'Democrat',   title: 'Incumbent Governor',                  note: '🏆 RE-ELECTED Nov 3 — defeated Blakeman by about 20 points', won: true },
    { name: 'Bruce Blakeman',   party: 'Republican', title: 'Nassau County Executive',             note: 'Lost Nov 3 (Trump-endorsed)' },
  ],
  IL: [
    { name: 'JB Pritzker', party: 'Democrat', title: 'Incumbent Governor', note: '🏆 RE-ELECTED Nov 3 to a 3rd term', won: true },
    { name: 'Darren Bailey', party: 'Republican', title: 'Former State Senator', note: 'Lost Nov 3 (also lost in 2022)' },
  ],
  PA: [
    { name: 'Josh Shapiro', party: 'Democrat', title: 'Incumbent Governor', note: '🏆 RE-ELECTED Nov 3', won: true },
    { name: 'Stacy Garrity', party: 'Republican', title: 'State Treasurer', note: 'Lost Nov 3' },
  ],
  OH: [
    { name: 'Mike DeWine',        party: 'Republican', title: 'Incumbent Governor',                         note: 'Term-limited — open race' },
    { name: 'Vivek Ramaswamy',    party: 'Republican', title: 'Entrepreneur / Former Presidential Candidate', note: 'Lost Nov 3 to Acton' },
    { name: 'Amy Acton',          party: 'Democrat',   title: 'Former Ohio Dept. of Health Director',        note: '🏆 ELECTED Nov 3 — defeated Ramaswamy; flips the seat from Republican to Democratic', won: true },
  ],
  GA: [
    // ── GENERAL ELECTION CONTESTANTS ──
    { name: 'Rick Jackson',         party: 'Republican', title: 'Businessperson',                       note: 'Lost Nov 3 to Bottoms' },
    { name: 'Keisha Lance Bottoms', party: 'Democrat',   title: 'Former Mayor of Atlanta',              note: '🏆 ELECTED Nov 3 — flips the seat from Republican to Democratic (Kemp was term-limited)', won: true },
    // ── DID NOT ADVANCE ──
    { name: 'Burt Jones',           party: 'Republican', title: 'Lt. Governor of Georgia',              note: 'Lost Republican primary runoff — June 16 (had Trump + Kemp endorsements)' },
    { name: 'Brian Kemp',           party: 'Republican', title: 'Incumbent Governor',                    note: 'Term-limited — open race' },
  ],
  MI: [
    { name: 'Gretchen Whitmer', party: 'Democrat',     title: 'Incumbent Governor',                      note: 'Term-limited — open race' },
    { name: 'Jocelyn Benson',   party: 'Democrat',     title: 'Secretary of State',                      note: '🏆 ELECTED Nov 3 — Democrats hold the seat', won: true },
    { name: 'John James',       party: 'Republican',   title: 'U.S. Representative (MI-10)',             note: 'Lost Nov 3 to Benson (Trump-endorsed)' },
    { name: 'Chris Swanson',    party: 'Democrat',     title: 'Genesee County Sheriff',                  note: 'Lost Aug 4 Democratic primary to Benson' },
    { name: 'Perry Johnson',    party: 'Republican',   title: 'Businessman (Perry Johnson Registrars Inc.)', note: 'Lost Aug 4 GOP primary to James, despite outspending him' },
    { name: 'Mike Cox',         party: 'Republican',   title: 'Former Michigan Attorney General',        note: 'Dropped out — July 17, 2026 (endorsed John James)' },
    { name: 'Aric Nesbitt',     party: 'Republican',   title: 'Michigan Senate Republican Leader',       note: 'Dropped out — June 22, 2026 (endorsed John James after Trump endorsement)' },
    { name: 'Mike Duggan',      party: 'Independent',  title: 'Former Mayor of Detroit',                 note: 'Dropped out — May 21, 2026' },
  ],
  AZ: [
    { name: 'Katie Hobbs', party: 'Democrat', title: 'Incumbent Governor', note: '🏆 RE-ELECTED Nov 3 — defeated Biggs by roughly 13 points', won: true },
    { name: 'Andy Biggs', party: 'Republican', title: 'U.S. Representative (AZ-5)', note: 'Lost Nov 3 to Hobbs (Trump-endorsed)' },
    { name: 'David Schweikert', party: 'Republican', title: 'U.S. Representative (AZ-1)', note: 'Lost July 22 GOP primary to Biggs' },
    { name: 'Karrin Taylor Robson', party: 'Republican', title: 'Business Executive / Former AZ Board of Regents', note: 'Dropped out — Feb 2026, citing concerns about a combative primary (Trump had endorsed her earlier, then also endorsed Biggs)' },
    { name: 'Kari Lake', party: 'Republican', note: 'Not running — announced (Aug 2026) she will not seek office again' },
  ],
  CO: [
    { name: 'Jared Polis', party: 'Democrat', title: 'Incumbent Governor', note: 'Term-limited — open race' },
    { name: 'Phil Weiser', party: 'Democrat', title: 'Attorney General', note: '🏆 ELECTED Nov 3 — Democrats hold the seat', won: true },
    { name: 'Victor Marx', party: 'Republican', title: 'Ministry leader', note: 'Lost Nov 3 to Weiser' },
    { name: 'Greg Lopez', party: 'Independent', note: 'Independent — lost Nov 3' },
  ],
  MN: [
    { name: 'Tim Walz', party: 'Democrat', title: 'Incumbent Governor', note: 'Withdrew from re-election in Jan 2026 amid a fraud scandal in state-funded social services' },
    { name: 'Amy Klobuchar', party: 'Democrat', title: 'U.S. Senator', note: '🏆 ELECTED Nov 3 — Minnesota\'s first female governor; DFL hold', won: true },
    { name: 'Lisa Demuth', party: 'Republican', title: 'Speaker of the Minnesota House', note: 'Lost Nov 3 to Klobuchar' },
  ],
  WI: [
    // Tony Evers is term-limited / retiring — open race. Primary was August 11, 2026.
    { name: 'Tony Evers',      party: 'Democrat',   title: 'Incumbent Governor',                   note: 'Retiring — open race' },
    { name: 'David Crowley',   party: 'Democrat',   title: 'Milwaukee County Executive',           note: '🏆 ELECTED Nov 3 — Democrats hold the seat (Evers retired)', won: true },
    { name: 'Francesca Hong',  party: 'Democrat',   title: 'State Representative',                 note: 'Lost Aug 11 Dem primary to Crowley by <4,000 votes (39.4%)' },
    { name: 'Kelda Roys',      party: 'Democrat',   title: 'State Senator',                        note: 'Lost Aug 11 Dem primary — 7.5%' },
    { name: 'Joel Brennan',    party: 'Democrat',   title: 'Former Sec. of Administration under Evers', note: 'Lost Aug 11 Dem primary — 4.7%' },
    { name: 'Sara Rodriguez',  party: 'Democrat',   title: 'Lt. Governor',                         note: 'Dropped out before Aug 11 primary' },
    { name: 'Mandela Barnes',  party: 'Democrat',   title: 'Former Lt. Governor',                  note: 'Dropped out — July 30, 2026, amid misconduct allegations investigation' },
    { name: 'Tom Tiffany',     party: 'Republican', title: 'U.S. Representative (WI-07)',          note: 'Lost Nov 3 to Crowley' },
    { name: 'Andrew Manske',   party: 'Republican', title: 'Republican candidate',                 note: 'Lost Aug 11 GOP primary — 3.8%' },
  ],
  NV: [
    { name: 'Joe Lombardo', party: 'Republican', title: 'Incumbent Governor', note: 'Lost Nov 3 — incumbent defeated by Aaron Ford' },
    { name: 'Aaron Ford', party: 'Democrat', title: 'Attorney General', note: '🏆 ELECTED Nov 3 — unseated Gov. Joe Lombardo, 51.5% to 44.2%; flips the seat from Republican to Democratic', won: true },
  ],
  OR: [
    { name: 'Tina Kotek', party: 'Democrat', title: 'Incumbent Governor', note: '🏆 RE-ELECTED Nov 3', won: true },
    { name: 'Christine Drazan', party: 'Republican', title: 'House Minority Leader', note: 'Lost Nov 3 to Kotek' },
  ],
  NH: [
    { name: 'Kelly Ayotte', party: 'Republican', title: 'Incumbent Governor', note: '🏆 RE-ELECTED Nov 3 — defeated Warmington', won: true },
    { name: 'Cinde Warmington', party: 'Democrat', title: 'Executive Councilor', note: 'Lost Nov 3 to Ayotte' },
  ],
  VT: [
    { name: 'Phil Scott', party: 'Republican', title: 'Incumbent Governor', note: '🏆 RE-ELECTED Nov 3 to a 6th two-year term', won: true },
    { name: 'Amanda Janoo', party: 'Democrat', title: 'Economist', note: 'Lost Nov 3 to Scott' },
  ],
  RI: [
    { name: 'Helena Foulkes', party: 'Democrat', title: 'Former CVS Health executive', note: '🏆 ELECTED Nov 3 — Democrats hold the seat after she defeated Gov. McKee in the Sept primary', won: true },
    { name: 'Dan McKee', party: 'Democrat', title: 'Incumbent Governor', note: 'Lost Sept 9 Dem primary — first governor in 8 years to lose a primary (63% disapproved of his handling of the Washington Bridge)' },
    { name: 'Aaron Guckian', party: 'Republican', note: 'Republican — lost Nov 3' },
    { name: 'Ken Block', party: 'Independent', note: 'Independent — finished second in a distant race, lost Nov 3' },
  ],
  MD: [
    { name: 'Wes Moore', party: 'Democrat', title: 'Incumbent Governor', note: '🏆 RE-ELECTED Nov 3', won: true },
    { name: 'Dan Cox', party: 'Republican', title: 'Former State Delegate', note: 'Lost Nov 3 (also lost in 2022)' },
  ],
  MA: [
    { name: 'Maura Healey', party: 'Democrat', title: 'Incumbent Governor', note: '🏆 RE-ELECTED Nov 3', won: true },
    { name: 'Mike Minogue', party: 'Republican', title: 'Former medical-device CEO', note: 'Lost Nov 3 to Healey' },
  ],
  CT: [
    // Correction: CT governor has no term limit — Lamont ran for a 3rd term.
    { name: 'Ned Lamont', party: 'Democrat', title: 'Incumbent Governor', note: '🏆 RE-ELECTED Nov 3 to a 3rd term', won: true },
    { name: 'Ryan Fazio', party: 'Republican', title: 'State Senator', note: 'Lost Nov 3 to Lamont' },
  ],
  NM: [
    { name: 'Michelle Lujan Grisham', party: 'Democrat', title: 'Incumbent Governor', note: 'Term-limited — open race' },
    { name: 'Deb Haaland', party: 'Democrat', title: 'Former U.S. Secretary of the Interior', note: '🏆 ELECTED Nov 3 — Democrats hold the seat (Lujan Grisham term-limited)', won: true },
    { name: 'Gregg Hull', party: 'Republican', title: 'Mayor of Rio Rancho', note: 'Lost Nov 3 to Haaland' },
  ],
  KS: [
    { name: 'Laura Kelly', party: 'Democrat', title: 'Incumbent Governor', note: 'Term-limited — open race' },
    { name: 'Cindy Holscher', party: 'Democrat', title: 'State Senator', note: '🏆 ELECTED Nov 3 — won by about 7,000 votes (under 1 point) after a close-race audit; the state certified the result and Masterson conceded. Democrats hold the seat. Sworn in Jan 11, 2027.', won: true },
    { name: 'Ty Masterson', party: 'Republican', title: 'Kansas Senate President', note: 'Lost Nov 3 by less than 1 point — conceded after a close-race audit was triggered' },
  ],
  IA: [
    { name: 'Kim Reynolds', party: 'Republican', title: 'Incumbent Governor', note: 'Not seeking re-election — open race' },
    { name: 'Rob Sand', party: 'Democrat', title: 'State Auditor', note: '🏆 ELECTED Nov 3 — flips the seat from Republican to Democratic (Reynolds did not run)', won: true },
    { name: 'Zach Lahn', party: 'Republican', note: 'Lost Nov 3 to Sand' },
  ],
  ME: [
    { name: 'Janet Mills', party: 'Democrat', title: 'Incumbent Governor', note: 'Term-limited — open race' },
    { name: 'Hannah Pingree', party: 'Democrat', title: 'Former Maine House Majority Leader', note: '🏆 ELECTED Nov 3 — Democrats hold the seat (Mills term-limited)', won: true },
    { name: 'Bobby Charles', party: 'Republican', note: 'Lost Nov 3 to Pingree' },
    { name: 'Rick Bennett', party: 'Independent', note: 'Independent — lost Nov 3' },
  ],
  AL: [
    { name: 'Kay Ivey', party: 'Republican', title: 'Incumbent Governor', note: 'Term-limited — open race' },
    { name: 'Tommy Tuberville', party: 'Republican', title: 'U.S. Senator', note: '🏆 ELECTED Nov 3 — Republicans hold the seat (Ivey term-limited)', won: true },
    { name: 'Doug Jones', party: 'Democrat', title: 'Former U.S. Senator', note: 'Lost Nov 3 to Tuberville' },
  ],
  AR: [
    { name: 'Sarah Huckabee Sanders', party: 'Republican', title: 'Incumbent Governor', note: '🏆 RE-ELECTED Nov 3', won: true },
    { name: 'Fred Love', party: 'Democrat', title: 'State Senator', note: 'Lost Nov 3 to Sanders' },
  ],
  TN: [
    { name: 'Bill Lee', party: 'Republican', title: 'Incumbent Governor', note: 'Term-limited — open race' },
    { name: 'Marsha Blackburn', party: 'Republican', title: 'U.S. Senator', note: '🏆 ELECTED Nov 3 — won by about 2.5 points, the closest TN governor race in decades; first woman elected governor of Tennessee. Takes office Jan 16, 2027.', won: true },
    { name: 'Jerri Green', party: 'Democrat', title: 'Attorney / First-time candidate', note: 'Lost Nov 3 to Blackburn' },
  ],
  OK: [
    { name: 'Kevin Stitt', party: 'Republican', title: 'Incumbent Governor', note: 'Term-limited — open race' },
    { name: 'Mike Mazzei', party: 'Republican', title: 'Former State Senator', note: '🏆 ELECTED Nov 3 — Republicans hold the seat (Stitt term-limited)', won: true },
    { name: 'Cyndi Munson', party: 'Democrat', title: 'State Representative', note: 'Lost Nov 3 to Mazzei' },
  ],
  SC: [
    { name: 'Henry McMaster', party: 'Republican', title: 'Incumbent Governor', note: 'Term-limited — open race' },
    { name: 'Alan Wilson', party: 'Republican', title: 'Attorney General', note: '🏆 ELECTED Nov 3 — Republicans hold the seat (McMaster term-limited)', won: true },
    { name: 'Jermaine Johnson', party: 'Democrat', title: 'State Representative', note: 'Lost Nov 3 to Wilson' },
  ],
  SD: [
    // Correction: the prior entry "Tony Gosch" was wrong — Noem's successor is Lt. Gov. Larry Rhoden.
    { name: 'Larry Rhoden', party: 'Republican', title: 'Incumbent Governor (succeeded Noem, who resigned to become U.S. Secretary of Homeland Security)', note: '🏆 ELECTED Nov 3 to a full term (he took over when Noem left for DHS)', won: true },
    { name: 'Dan Ahlers', party: 'Democrat', title: 'Former State Senator', note: 'Lost Nov 3 to Rhoden' },
  ],
  WY: [
    { name: 'Mark Gordon', party: 'Republican', title: 'Incumbent Governor', note: 'Term-limited — open race' },
    { name: 'Eric Barlow', party: 'Republican', title: 'State Senator', note: '🏆 ELECTED Nov 3 — Republicans hold the seat (Gordon term-limited)', won: true },
    { name: 'Megan Degenfelder', party: 'Republican', title: 'State Superintendent of Public Instruction', note: 'Lost Aug 18 GOP primary despite Trump endorsement' },
    { name: 'Ken Casner', party: 'Democrat', note: 'Lost Nov 3 to Barlow' },
  ],
  ID: [
    { name: 'Brad Little', party: 'Republican', title: 'Incumbent Governor', note: '🏆 RE-ELECTED Nov 3', won: true },
    { name: 'Terri Pickens Manweiler', party: 'Democrat', note: 'Lost Nov 3 to Little' },
  ],
  HI: [
    { name: 'Josh Green', party: 'Democrat', title: 'Incumbent Governor', note: '🏆 RE-ELECTED Nov 3', won: true },
    { name: 'Gary Cordery', party: 'Republican', note: 'Lost Nov 3 to Green' },
  ],
  AK: [
    // Dunleavy is term-limited. Top-4 nonpartisan primary (Aug 18) feeds a ranked-choice Nov. general.
    { name: 'Jonathan Kreiss-Tomkins', party: 'Democrat', title: 'Governor of Alaska (sworn in Dec 7, 2026)', note: '🏆 ELECTED Nov 3 — won outright with 51.1% of first-choice votes (certified Nov 23); sworn in Dec 7 at age 37, the youngest governor in state history and the first Democrat elected governor in more than two decades. Flips the seat from Republican to Democratic (Dunleavy term-limited).', won: true },
    { name: 'Bernadette Wilson', party: 'Republican', note: 'Lost Nov 3 — finished second' },
    { name: 'Dave Bronson', party: 'Republican', title: 'Former Mayor of Anchorage', note: 'Lost Nov 3 — finished third' },
    { name: 'Treg Taylor', party: 'Republican', note: 'Lost Nov 3 (took Begich\'s spot on the ballot after Begich withdrew)' },
    { name: 'Tom Begich', party: 'Democrat', title: 'Former State Senator', note: 'Finished 2nd in the Aug 18 primary (20.1%), then withdrew from the race' },
    { name: 'Mike Dunleavy', party: 'Republican', title: 'Incumbent Governor', note: 'Term-limited — not on the ballot' },
  ],
  NE: [
    { name: 'Jim Pillen', party: 'Republican', title: 'Incumbent Governor', note: '🏆 RE-ELECTED Nov 3', won: true },
    { name: 'Lynne Walz', party: 'Democrat', note: 'Lost Nov 3 to Pillen' },
  ],
};

// State campaign finance database URLs
const STATE_FINANCE_URLS: Record<string, { name: string; url: string }> = {
  CA: { name: 'Cal-Access', url: 'https://cal-access.sos.ca.gov/Campaign/Candidates/' },
  TX: { name: 'Texas Ethics Commission', url: 'https://www.ethics.state.tx.us/search/cf/CandidateSearch.php' },
  FL: { name: 'Florida Division of Elections', url: 'https://dos.myflorida.com/elections/candidates-committees/' },
  NY: { name: 'NY Board of Elections', url: 'https://publicreporting.elections.ny.gov/' },
  IL: { name: 'Illinois State Board of Elections', url: 'https://www.elections.il.gov/' },
  PA: { name: 'PA DOS Campaign Finance', url: 'https://www.campaignfinanceonline.pa.gov/' },
  OH: { name: 'Ohio SOS Campaign Finance', url: 'https://www6.ohiosos.gov/campaign-finance-overview/' },
  GA: { name: 'Georgia Ethics Commission', url: 'https://media.ethics.ga.gov/search/Campaign/Campaign_ByName.aspx' },
  WA: { name: 'WA Public Disclosure Commission', url: 'https://www.pdc.wa.gov/browse/candidates-and-campaigns' },
  MI: { name: 'Michigan Campaign Finance', url: 'https://cfrsearch.nictusa.com/candidate/search' },
};

// ── State names ───────────────────────────────────────────────────────────────
const STATE_NAMES: Record<string, string> = {
  CA: 'California', TX: 'Texas', FL: 'Florida', NY: 'New York',
  IL: 'Illinois', PA: 'Pennsylvania', OH: 'Ohio', GA: 'Georgia',
  NC: 'North Carolina', MI: 'Michigan', NJ: 'New Jersey', VA: 'Virginia',
  WA: 'Washington', AZ: 'Arizona', MA: 'Massachusetts', TN: 'Tennessee',
  IN: 'Indiana', MO: 'Missouri', MD: 'Maryland', WI: 'Wisconsin',
  CO: 'Colorado', MN: 'Minnesota', SC: 'South Carolina', AL: 'Alabama',
  LA: 'Louisiana', KY: 'Kentucky', OR: 'Oregon', OK: 'Oklahoma',
  CT: 'Connecticut', UT: 'Utah', IA: 'Iowa', NV: 'Nevada',
  AR: 'Arkansas', MS: 'Mississippi', KS: 'Kansas', NM: 'New Mexico',
  NE: 'Nebraska', ID: 'Idaho', WV: 'West Virginia', HI: 'Hawaii',
  NH: 'New Hampshire', ME: 'Maine', MT: 'Montana', RI: 'Rhode Island',
  DE: 'Delaware', SD: 'South Dakota', ND: 'North Dakota', AK: 'Alaska',
  VT: 'Vermont', WY: 'Wyoming',
};

const getStateRaces = unstable_cache(
  async (state: string) => {
    const hasGovRace = GOV_STATES_2026.includes(state);
    const hasSenateRace = SENATE_STATES_2026.includes(state);
    const stateName = STATE_NAMES[state] || state;

    // Use our hardcoded known candidates as the primary source
    // (FollowTheMoney API is unreliable — ConnectTimeoutError)
    const knownCandidates = KNOWN_GOV_CANDIDATES[state] || [];
    const financeDb = STATE_FINANCE_URLS[state] || null;

    // Winners first; Array.sort is stable, so the rest keep their listed order.
    const govCandidates = knownCandidates.map(c => ({
      ...c,
      raised: 0,
      raisedFmt: c.raisedFmt || null,
    })).sort((a, b) => Number(!!b.won) - Number(!!a.won));

    const govSource = knownCandidates.length > 0 ? 'Known Announced Candidates' : '';

    return {
      state,
      stateName,
      hasGovRace,
      hasSenateRace,
      govCandidates,
      govSource,
      financeDb,
      dataNote: 'Nov 3 2026 results: Democrats won 24 of the 36 governor races, flipping six seats from Republicans (Alaska, Georgia, Iowa, Nevada, Ohio, Texas) and losing none; Republicans won 12. Kansas was decided by under 1 point (AP call, Masterson conceded), and Florida and Tennessee were within about 2.5 points. Kansas and Alaska have certified; Alaska\'s Jonathan Kreiss-Tomkins took office Dec 7 and most other winners are sworn in in January 2027.',
    };
  },
  ['stateraces-2026-v19'],
  { revalidate: 3600 * 24 } // 24 hours — static data doesn't need frequent refresh
);

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const state = searchParams.get('state');
  if (!state) return NextResponse.json({ error: 'state required' }, { status: 400 });
  try {
    const data = await getStateRaces(state);
    return NextResponse.json(data);
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
