// scores.js: the scores Dave's Redistricting shows, in plain JavaScript.
// Not here: its "know it when you see it" compactness score, and geographic bias.
// No map, no page and no other library in here: numbers go in, numbers come out.
//
// The formulas and constants come from Dave's published scoring code,
// github.com/dra2020/dra-analytics, version 5.0.2, used under its MIT license:
//
//   Copyright (c) 2021-2025 Social Good Fund for Dave's Redistricting.
//   Permission is hereby granted, free of charge, to any person obtaining a copy
//   of this software and associated documentation files (the "Software"), to deal
//   in the Software without restriction, including without limitation the rights
//   to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
//   copies of the Software, and to permit persons to whom the Software is
//   furnished to do so, subject to the following conditions:
//   The above copyright notice and this permission notice shall be included in all
//   copies or substantial portions of the Software.
//   THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
//   IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
//   FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
//   AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
//   LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
//   OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
//   SOFTWARE.
//
// Conventions, the same as in Dave's:
//   Shares run from 0 to 1. A vote share is always the Democratic share of the
//   two-party vote, D / (D + R).
//   In every bias measure, above 0 favors Republicans and below 0 favors Democrats.
//   Ratings are whole numbers from 0 to 100.
//   undefined means "this can't be worked out here", never zero.

const EPSILON = 1e-6;
const sum = list => list.reduce((a, b) => a + b, 0);
const average = list => sum(list) / list.length;
const near = (a, b, gap = EPSILON) => Math.abs(a - b) < gap;
const clamp = (x, low, high) => Math.max(Math.min(x, high), low);

function median(list) {
  const s = [...list].sort((a, b) => a - b), mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

// ---------------------------------------------------------------- seat chances

// A standard approximation of the error function, good to about 7 decimals.
function erf(x) {
  const n = Math.abs(x), t = 1 / (1 + 0.3275911 * n);
  const y = 1 - (0.254829592 * t - 0.284496736 * t ** 2 + 1.421413741 * t ** 3
    - 1.453152027 * t ** 4 + 1.061405429 * t ** 5) * Math.E ** (-1 * n ** 2);
  return x < 0 ? -y : y;
}

// The chance a Democrat wins a district with this vote share.
// 50% gives an even chance, 52% about 69%, 55% about 89%.
export const seatChance = v => 0.5 * (1 + erf((v - 0.5) / (0.02 * Math.sqrt(8))));

// How much a district could swing: 1 at 50-50, near 0 when it's safe.
export const swingChance = v => 1 - 4 * (seatChance(v) - 0.5) ** 2;

export const likelySeats = shares => sum(shares.map(seatChance));

// ---------------------------------------------------------------- partisan

// The seats-votes curve: seats won if the whole state moved to each vote share
// from 25% to 75%, in half-point steps. Districts move in proportion.
export function seatsVotesCurve(statewide, shares) {
  const points = [];
  for (let v = 0.25; v <= 0.75 + EPSILON; v += 0.005) {
    let moved = shares;
    if (v < statewide) moved = shares.map(d => d * (v / statewide));
    else if (v > statewide) moved = shares.map(d => 1 - (1 - d) * ((1 - v) / (1 - statewide)));
    points.push({ v, s: likelySeats(moved) / shares.length });
  }
  return points;
}

// The points on either side of a value along the curve.
function around(points, key, value) {
  let below, above;
  for (const p of points) { if (p[key] <= value) below = p; else break; }
  for (const p of points) if (p[key] >= value) { above = p; break; }
  return [below, above];
}

// Everything in Dave's partisan tables, from the statewide share and each district's.
export function partisan(statewide, shares) {
  const n = shares.length;
  const proportionalSeats = Math.round(n * statewide - EPSILON);
  const seats = likelySeats(shares), seatShare = seats / n;

  const curveD = seatsVotesCurve(statewide, shares);
  const curveR = curveD.map(p => ({ v: 1 - p.v, s: 1 - p.s })).sort((a, b) => a.v - b.v);

  // Seats bias: how far from half the seats, in a tied election.
  const tied = curveD.find(p => near(p.v, 0.5, 0.001));
  const seatsBias = tied ? 0.5 - tied.s : undefined;

  // Votes bias: extra votes needed to win half the seats.
  let votesBias;
  const [lowS, highS] = around(curveD, 's', 0.5);
  if (lowS && highS) votesBias = highS.s === lowS.s ? 0
    : lowS.v + (highS.v - lowS.v) / (highS.s - lowS.s) * (0.5 - lowS.s) - 0.5;

  // Geometric seats bias: the gap between the two parties' curves at the real vote.
  let geometricBias;
  const gap = curveD.map((p, i) => ({ v: p.v, s: 0.5 * (curveR[i].s - p.s) }));
  const [lowG, highG] = around(gap, 'v', statewide);
  if (lowG && highG) geometricBias = highG.v === lowG.v ? lowG.s
    : lowG.s + (highG.s - lowG.s) / (highG.v - lowG.v) * (statewide - lowG.v);

  // Global symmetry: the whole area between the two curves.
  const symmetry = sum(curveD.map((p, i) => Math.abs(p.s - curveR[i].s) / 2)) / 100 * (seatsBias < 0 ? -1 : 1);

  // Average winning shares, weighted by each side's chances. Republican share is the axis.
  const winD = Math.min(1 - sum(shares.map(v => seatChance(v) * v)) / seats, 0.5);
  const winR = Math.max(sum(shares.map(v => seatChance(1 - v) * (1 - v))) / (n - seats), 0.5);
  const sweep = seatShare > 1 - 1 / n || seatShare < 1 / n;

  let declination;
  if (!sweep && n >= 5 && !near(winR, 0.5) && !near(winD, 0.5)) {
    const degrees = r => r * (180 / Math.PI);
    const left = degrees(Math.atan((seatShare / 2) / (0.5 - winD)));
    const right = degrees(Math.atan(((1 + seatShare) / 2 - seatShare) / (winR - 0.5)));
    declination = right - left;
  }

  // Responsiveness: how fast seats change with votes, right where the state is now.
  let responsiveness;
  const [lowV, highV] = around(curveD, 'v', statewide);
  if (lowV && highV && !near(highV.v, lowV.v)) responsiveness = (highV.s - lowV.s) / (highV.v - lowV.v);
  const balanced = statewide >= 0.45 && statewide <= 0.55;
  const responsive = sum(shares.map(swingChance));

  return {
    proportionalSeats, likelySeats: seats, seatShare,
    firstPastPostSeats: shares.filter(v => v > 0.5).length,
    disproportionality: proportionalSeats / n - seatShare,
    seatsBias, votesBias, geometricBias, symmetry, declination,
    efficiencyGap: 2 * (statewide - 0.5) - (seatShare - 0.5),
    proportional: statewide - seatShare,
    meanMedian: (statewide || average(shares)) - median(shares),
    meanMedianDistricts: average(shares) - median(shares),
    turnoutBias: statewide - average(shares),
    lopsided: sweep ? undefined : (0.5 - winD) - (winR - 0.5),
    gamma: responsiveness ? 0.5 + responsiveness * (statewide - 0.5) - seatShare : undefined,
    responsiveness,
    winnersBonus: near(statewide, 0.5) ? undefined : (seatShare - 0.5) / (statewide - 0.5),
    minimalInverse: !responsiveness || near(responsiveness, 0) ? undefined
      : Math.max(1 / responsiveness - (balanced ? 0.1 : 0.2), 0),
    responsiveDistricts: responsive, responsiveShare: responsive / n,
    competitiveCount: shares.filter(v => v >= 0.45 && v <= 0.55).length,
    curveD, curveR, averageWinD: winD, averageWinR: winR,
  };
}

// The rank-votes graph: districts from least to most Democratic, evenly spaced.
export function rankVotes(shares) {
  const s = [...shares].sort((a, b) => a - b);
  return s.map((v, i) => ({ rank: (i + 0.5) / s.length, share: v }));
}

// ---------------------------------------------------------------- minority representation

export const GROUPS = ['black', 'hispanic', 'pacific', 'asian', 'native'];
const BUCKETS = [0.35, 0.40, 0.45, 0.50, 0.55, 0.60];

// The chance a group can elect its candidate, from its share of voting-age people.
// Below 37% counts as none. Black and all-minority shares get a 15-point head start,
// other groups half of that. This is Dave's rule of thumb, not a legal test.
export function opportunity(share, group) {
  if (share < 0.37) return 0;
  const head = group === 'black' || group === 'minority' ? 0.15 : 0.075;
  return Math.min(seatChance(clamp(share + head, 0, 1)), 1);
}

// statewide and each district: { minority, black, hispanic, pacific, asian, native } as shares.
export function minority(statewide, districts) {
  const table = {}, chances = {};
  for (const g of ['minority', ...GROUPS]) {
    const counts = BUCKETS.map((low, i) =>
      districts.filter(d => d[g] >= low && (i === 5 || d[g] < BUCKETS[i + 1])).length);
    table[g] = { counts, share: statewide[g], proportional: Math.round(statewide[g] * districts.length) };
    chances[g] = sum(districts.map(d => (d[g] >= 0.35 ? opportunity(d[g], g) : 0)));
  }
  return {
    table,
    opportunityDistricts: sum(GROUPS.map(g => chances[g])),
    proportionalOpportunities: sum(GROUPS.map(g => table[g].proportional)),
    coalitionDistricts: chances.minority,
    proportionalCoalitions: table.minority.proportional,
  };
}

// Racially polarized voting: a straight line through the precincts of one district.
// points: { x: group's share of voting-age people, y: Democratic share }.
// support is the line's value at 100% of the group. error is its standard error.
export function demographicVoting(points) {
  const fit = pts => {
    const n = pts.length, xs = sum(pts.map(p => p.x)), ys = sum(pts.map(p => p.y));
    const xy = sum(pts.map(p => p.x * p.y)), xx = sum(pts.map(p => p.x ** 2)), yy = sum(pts.map(p => p.y ** 2));
    const slope = (n * xy - xs * ys) / (n * xx - xs * xs), start = (ys - slope * xs) / n;
    const r2 = ((n * xy - xs * ys) / Math.sqrt((n * xx - xs * xs) * (n * yy - ys * ys))) ** 2;
    const mid = xs / n, spread = sum(pts.map(p => (p.x - mid) ** 2));
    const miss = sum(pts.map(p => (p.y - (slope * p.x + start)) ** 2)) / (n - 2);
    return { slope, start, r2, error: Math.sqrt(miss * (1 / n + mid ** 2 / spread)) };
  };
  const line = fit(points), flipped = fit(points.map(p => ({ x: 1 - p.x, y: p.y })));
  return { slope: line.slope, intercept: line.start, r2: line.r2, support: flipped.start, error: flipped.error };
}

// ---------------------------------------------------------------- shape

// diameter is the smallest circle that holds the whole district.
export const reock = (area, diameter) => (4 * area) / (Math.PI * diameter ** 2);
export const polsbyPopper = (area, perimeter) => (4 * Math.PI * area) / perimeter ** 2;

// ---------------------------------------------------------------- counties and districts split

// people[district][county] = people of that county in that district.
export function splitting(people) {
  const D = people.length, C = people[0].length, byDistrict = new Float64Array(D), byCounty = new Float64Array(C);
  for (let d = 0; d < D; d++) for (let c = 0; c < C; c++) { byDistrict[d] += people[d][c]; byCounty[c] += people[d][c]; }
  // at: how many people one piece holds. totals and others: how many the whole row holds, and each whole column.
  const score = (at, totals, others) => {
    const all = sum(Array.from(totals)); let out = 0;
    for (let r = 0; r < totals.length; r++) {
      if (!(totals[r] > 0)) continue;
      // Pieces that are a whole district (or a whole county) are pooled, so they don't count as splits.
      let pooled = 0, roots = 0;
      for (let o = 0; o < others.length; o++) { const x = at(r, o); if (!(x > 0)) continue; if (Math.abs(x - others[o]) < 15) pooled += x; else roots += Math.sqrt(x / totals[r]); }
      out += totals[r] / all * (Math.sqrt(pooled / totals[r]) + roots);
    }
    return out;
  };
  return { county: score((c, d) => people[d][c], byCounty, byDistrict), district: score((d, c) => people[d][c], byDistrict, byCounty) };
}

// How much of one map's district (or one community) stays together in another.
// parts: share of its people in each new district.
export function kept(parts) {
  const p = parts.filter(x => x > 0);
  return { effectiveSplits: 1 / sum(p.map(x => x ** 2)) - 1, uncertainty: Math.max(0, -sum(p.map(x => x * Math.log2(x)))) };
}

// ---------------------------------------------------------------- population

export function population(people, ideal, legislative = false) {
  const full = people.filter(p => p > 0);
  const range = full.length > 1 ? Math.max(...full) - Math.min(...full) : 0;
  const limit = legislative ? 0.10 : 0.0075;
  return { range, deviation: range / ideal, limit, roughlyEqual: full.length > 1 && range / ideal <= limit };
}

// ---------------------------------------------------------------- the 0 to 100 ratings

// Places a number between "worst" (0) and "best" (100) on a straight line.
const scale = (x, worst, best) =>
  Math.round(clamp((x - worst) / (best - worst), 0, 1) * 100);

export function rateProportionality(disproportionality, statewide, seatShare) {
  // Clearly fewer votes but more seats scores zero.
  if ((statewide < 0.48 && seatShare > 0.5) || (1 - statewide < 0.48 && 1 - seatShare > 0.5)) return 0;
  // The side with more votes may have a bonus: 2 points of seats per point of votes.
  const bonus = Math.abs(statewide - 0.5);
  let off = disproportionality;
  if (statewide > 0.5 && off < 0) off = Math.min(off + bonus, 0);
  else if (statewide < 0.5 && off > 0) off = Math.max(off - bonus, 0);
  return Math.round((1 - clamp(Math.abs(off), 0, 0.2) / 0.2) * 100);
}

export const rateCompetitiveness = responsiveShare => scale(responsiveShare, 0, 0.75);

export function rateMinority(m) {
  const part = (got, share) => (share > 0 ? Math.round(Math.min(got, share) / share * 100) : 0);
  const own = part(m.opportunityDistricts, m.proportionalOpportunities);
  const coalition = part(m.coalitionDistricts, m.proportionalCoalitions);
  return Math.round(Math.min(own + 0.5 * Math.max(coalition - own, 0), 100));
}

export const rateReock = r => scale(r, 0.25, 0.5);
export const ratePolsby = p => scale(p, 0.1, 0.5);
export const rateCompactness = (avgReock, avgPolsby) =>
  Math.round((rateReock(avgReock) * 50 + ratePolsby(avgPolsby) * 50) / 100);

export function rateSplitting(split, counties, districts) {
  const few = Math.min(counties, districts), many = Math.max(counties, districts);
  const target = 1.2 * ((few - 1) / many) + (1 - (few - 1) / many);
  const rate = (raw, best) => {
    const x = Math.round((1 - clamp((raw - best) / (best * 1.33 - best), 0, 1)) * 100);
    return x === 100 && raw > 1 ? 99 : x;          // 100 is only for no splits at all
  };
  const county = rate(split.county, counties > districts ? target : 1.2);
  const district = rate(split.district, counties > districts ? 1.2 : target);
  let both = Math.round((county * 50 + district * 50) / 100);
  if (both === 100 && (county < 100 || district < 100)) both = 99;
  return { county, district, both };
}

export function ratePopulation(deviation, legislative = false) {
  const worst = legislative ? 0.10 : 0.0075, best = legislative ? 0.10 * (0.002 / 0.0075) : 0.002;
  const low = 1 - worst, high = 1 - best;         // same order of steps as Dave's, so rounding matches
  return Math.round((clamp(1 - clamp(deviation, 0, 1), low, high) - low) / (high - low) * 100);
}

// John Nagle's scale: 50 points at 6% seats bias, and at 2% votes bias.
export function rateBias(seatsBias, votesBias) {
  const one = (x, half) => Math.round(100 * Math.exp(-Math.abs(x / (half / Math.log(0.5)))));
  return Math.round((one(seatsBias, 0.06) + one(votesBias, 0.02)) / 2);
}

// The five ratings on Dave's radar chart, in his order.
export function fiveRatings({ statewide, shares, groupsStatewide, groupsByDistrict, avgReock, avgPolsby, peopleByCounty }) {
  const p = partisan(statewide, shares), m = minority(groupsStatewide, groupsByDistrict);
  const counties = peopleByCounty[0].length;
  return {
    proportionality: rateProportionality(p.disproportionality, statewide, p.seatShare),
    competitiveness: rateCompetitiveness(p.responsiveShare),
    minority: rateMinority(m),
    compactness: rateCompactness(avgReock, avgPolsby),
    splitting: rateSplitting(splitting(peopleByCounty), counties, shares.length).both,
  };
}

// ---------------------------------------------------------------- finding pieces and holes

// touching: { id: [ids it touches] }, with OUTSIDE for the state's edge.
export const OUTSIDE = 'OUT_OF_STATE';

// The connected pieces of one district, biggest first. One piece means connected.
export function pieces(ids, touching) {
  const left = new Set(ids), found = [];
  while (left.size) {
    const first = left.values().next().value, piece = [first];
    left.delete(first);
    for (let i = 0; i < piece.length; i++) {
      for (const next of touching[piece[i]] || []) if (left.delete(next)) piece.push(next);
    }
    found.push(piece);
  }
  return found.sort((a, b) => b.length - a.length);
}

// True when a district sits entirely inside one other district, like a donut hole.
export function isHole(ids, districtOf, touching) {
  if (!ids.length) return true;
  const mine = districtOf(ids[0]);
  let around;
  for (const id of ids) for (const next of touching[id] || []) {
    if (next === OUTSIDE) return false;
    const d = districtOf(next);
    if (d === undefined) return false;             // unassigned land counts as an edge
    if (d !== mine) { if (around !== undefined && around !== d) return false; around = d; }
  }
  return true;
}
