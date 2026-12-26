import Match from '../models/Match.js';
import Ball from '../models/Ball.js';
import Prediction from '../models/Prediction.js';
import Chat from '../models/Chat.js';
import { generateBallCommentary } from './aiService.js';

export const INDIA_PLAYERS = [
  { id:'ind-1', name:'Abhishek Sharma', role:'Batter', battingStyle:'Left-hand bat', bowlingStyle:'Slow left-arm orthodox', isCaptain:false, isViceCaptain:false, isWicketkeeper:false, isPlaying:true },
  { id:'ind-2', name:'Sanju Samson', role:'Wicketkeeper', battingStyle:'Right-hand bat', bowlingStyle:'None', isCaptain:false, isViceCaptain:false, isWicketkeeper:true, isPlaying:true },
  { id:'ind-3', name:'Suryakumar Yadav', role:'Batter', battingStyle:'Right-hand bat', bowlingStyle:'Right-arm medium', isCaptain:true, isViceCaptain:false, isWicketkeeper:false, isPlaying:true },
  { id:'ind-4', name:'Tilak Varma', role:'Batter', battingStyle:'Left-hand bat', bowlingStyle:'Right-arm off break', isCaptain:false, isViceCaptain:false, isWicketkeeper:false, isPlaying:true },
  { id:'ind-5', name:'Hardik Pandya', role:'All-rounder', battingStyle:'Right-hand bat', bowlingStyle:'Right-arm fast-medium', isCaptain:false, isViceCaptain:true, isWicketkeeper:false, isPlaying:true },
  { id:'ind-6', name:'Rinku Singh', role:'Batter', battingStyle:'Left-hand bat', bowlingStyle:'Right-arm off break', isCaptain:false, isViceCaptain:false, isWicketkeeper:false, isPlaying:true },
  { id:'ind-7', name:'Shivam Dube', role:'All-rounder', battingStyle:'Left-hand bat', bowlingStyle:'Right-arm medium', isCaptain:false, isViceCaptain:false, isWicketkeeper:false, isPlaying:true },
  { id:'ind-8', name:'Axar Patel', role:'All-rounder', battingStyle:'Left-hand bat', bowlingStyle:'Slow left-arm orthodox', isCaptain:false, isViceCaptain:false, isWicketkeeper:false, isPlaying:true },
  { id:'ind-9', name:'Kuldeep Yadav', role:'Bowler', battingStyle:'Left-hand bat', bowlingStyle:'Left-arm wrist spin', isCaptain:false, isViceCaptain:false, isWicketkeeper:false, isPlaying:true },
  { id:'ind-10', name:'Jasprit Bumrah', role:'Bowler', battingStyle:'Right-hand bat', bowlingStyle:'Right-arm fast', isCaptain:false, isViceCaptain:false, isWicketkeeper:false, isPlaying:true },
  { id:'ind-11', name:'Arshdeep Singh', role:'Bowler', battingStyle:'Left-hand bat', bowlingStyle:'Left-arm fast-medium', isCaptain:false, isViceCaptain:false, isWicketkeeper:false, isPlaying:true },
  { id:'ind-res-1', name:'Jitesh Sharma', role:'Wicketkeeper', battingStyle:'Right-hand bat', bowlingStyle:'None', isCaptain:false, isViceCaptain:false, isWicketkeeper:true, isPlaying:false },
  { id:'ind-res-2', name:'Washington Sundar', role:'All-rounder', battingStyle:'Left-hand bat', bowlingStyle:'Right-arm off break', isCaptain:false, isViceCaptain:false, isWicketkeeper:false, isPlaying:false },
];
export const AUSTRALIA_PLAYERS = [
  { id:'aus-1', name:'Travis Head', role:'Batter', battingStyle:'Left-hand bat', bowlingStyle:'Right-arm off break', isCaptain:false, isViceCaptain:false, isWicketkeeper:false, isPlaying:true },
  { id:'aus-2', name:'Mitchell Marsh', role:'All-rounder', battingStyle:'Right-hand bat', bowlingStyle:'Right-arm medium', isCaptain:true, isViceCaptain:false, isWicketkeeper:false, isPlaying:true },
  { id:'aus-3', name:'Josh Inglis', role:'Wicketkeeper', battingStyle:'Right-hand bat', bowlingStyle:'None', isCaptain:false, isViceCaptain:false, isWicketkeeper:true, isPlaying:true },
  { id:'aus-4', name:'Glenn Maxwell', role:'All-rounder', battingStyle:'Right-hand bat', bowlingStyle:'Right-arm off break', isCaptain:false, isViceCaptain:true, isWicketkeeper:false, isPlaying:true },
  { id:'aus-5', name:'Tim David', role:'Batter', battingStyle:'Right-hand bat', bowlingStyle:'Right-arm off break', isCaptain:false, isViceCaptain:false, isWicketkeeper:false, isPlaying:true },
  { id:'aus-6', name:'Marcus Stoinis', role:'All-rounder', battingStyle:'Right-hand bat', bowlingStyle:'Right-arm medium', isCaptain:false, isViceCaptain:false, isWicketkeeper:false, isPlaying:true },
  { id:'aus-7', name:'Cameron Green', role:'All-rounder', battingStyle:'Right-hand bat', bowlingStyle:'Right-arm fast-medium', isCaptain:false, isViceCaptain:false, isWicketkeeper:false, isPlaying:true },
  { id:'aus-8', name:'Pat Cummins', role:'Bowler', battingStyle:'Right-hand bat', bowlingStyle:'Right-arm fast', isCaptain:false, isViceCaptain:false, isWicketkeeper:false, isPlaying:true },
  { id:'aus-9', name:'Mitchell Starc', role:'Bowler', battingStyle:'Left-hand bat', bowlingStyle:'Left-arm fast', isCaptain:false, isViceCaptain:false, isWicketkeeper:false, isPlaying:true },
  { id:'aus-10', name:'Josh Hazlewood', role:'Bowler', battingStyle:'Left-hand bat', bowlingStyle:'Right-arm fast-medium', isCaptain:false, isViceCaptain:false, isWicketkeeper:false, isPlaying:true },
  { id:'aus-11', name:'Adam Zampa', role:'Bowler', battingStyle:'Right-hand bat', bowlingStyle:'Right-arm leg break', isCaptain:false, isViceCaptain:false, isWicketkeeper:false, isPlaying:true },
  { id:'aus-res-1', name:'Matthew Short', role:'All-rounder', battingStyle:'Right-hand bat', bowlingStyle:'Right-arm off break', isCaptain:false, isViceCaptain:false, isWicketkeeper:false, isPlaying:false },
  { id:'aus-res-2', name:'Sean Abbott', role:'All-rounder', battingStyle:'Right-hand bat', bowlingStyle:'Right-arm fast-medium', isCaptain:false, isViceCaptain:false, isWicketkeeper:false, isPlaying:false },
];
export const INDIA_LINEUP = INDIA_PLAYERS.filter((player) => player.isPlaying).map((player) => player.name);
export const AUSTRALIA_LINEUP = AUSTRALIA_PLAYERS.filter((player) => player.isPlaying).map((player) => player.name);
const AUSTRALIA_BOWLERS = ['Mitchell Starc', 'Josh Hazlewood', 'Pat Cummins', 'Adam Zampa'];
const INDIA_BOWLERS = ['Jasprit Bumrah', 'Mohammed Siraj', 'Hardik Pandya', 'Kuldeep Yadav'];

export async function ensureDemoMatch() {
  return Match.findOneAndUpdate(
    { matchId: 'demo' },
    {
      $setOnInsert: {
        matchId: 'demo',
        name: 'India vs Australia',
        teamA: 'India',
        teamB: 'Australia',
        status: 'live',
      },
    },
    { upsert: true, returnDocument: 'after' }
  );
}

export async function ensureFixtureMatches() {
  const fixtures = [
    {
      matchId: 'ind-eng-3rd-t20',
      name: 'India vs England',
      teamA: 'India',
      teamB: 'England',
      status: 'completed',
      tournament: 'India Tour of England',
      venue: 'The Oval, London',
      result: 'India won by 18 runs',
      runs: 247,
      wickets: 4,
      legalBalls: 120,
      completedAt: new Date('2026-12-20T18:30:00Z'),
    },
    {
      matchId: 'aus-nz-t20',
      name: 'Australia vs New Zealand',
      teamA: 'Australia',
      teamB: 'New Zealand',
      status: 'completed',
      tournament: 'Australia vs New Zealand T20 Series',
      venue: 'Sydney Cricket Ground',
      result: 'Australia won by 6 wickets',
      runs: 181,
      wickets: 4,
      legalBalls: 112,
      completedAt: new Date('2026-12-22T14:00:00Z'),
    },
    {
      matchId: 'ind-sa-t20',
      name: 'India vs South Africa',
      teamA: 'India',
      teamB: 'South Africa',
      status: 'upcoming',
      tournament: 'India Tour of South Africa',
      venue: 'Wankhede Stadium, Mumbai',
      startTime: new Date('2026-12-28T19:30:00Z'),
    },
    {
      matchId: 'aus-pak-t20',
      name: 'Australia vs Pakistan',
      teamA: 'Australia',
      teamB: 'Pakistan',
      status: 'upcoming',
      tournament: 'Australia vs Pakistan T20 Series',
      venue: 'Melbourne Cricket Ground',
      startTime: new Date('2026-12-30T19:30:00Z'),
    },
  ];

  for (const fixture of fixtures) {
    await Match.findOneAndUpdate(
      { matchId: fixture.matchId },
      {
        $setOnInsert: {
          matchId: fixture.matchId,
          name: fixture.name,
          teamA: fixture.teamA,
          teamB: fixture.teamB,
          status: fixture.status,
          tournament: fixture.tournament,
          venue: fixture.venue,
          startTime: fixture.startTime || null,
          result: fixture.result || '',
          innings: 1,
          runs: fixture.runs || 0,
          wickets: fixture.wickets || 0,
          legalBalls: fixture.legalBalls || 0,
          lastSeq: fixture.legalBalls || 0,
        },
      },
      { upsert: true, returnDocument: 'after' }
    );
  }

  for (const matchId of ['ind-eng-3rd-t20', 'aus-nz-t20']) {
    const existing = await Ball.findOne({ matchId });
    if (existing) continue;
    const lineup = matchId === 'ind-eng-3rd-t20'
      ? INDIA_LINEUP
      : AUSTRALIA_LINEUP;
    const opponentBowler = matchId === 'ind-eng-3rd-t20'
      ? ['Jofra Archer', 'Mark Wood', 'Adil Rashid', 'Sam Curran']
      : ['Trent Boult', 'Matt Henry', 'Mitchell Santner', 'Lockie Ferguson'];
    const ballCount = matchId === 'ind-eng-3rd-t20' ? 120 : 112;
    const deliveries = [];
    let wicketCount = 0;
    let batterIndex = 0;
    let score = 0;
    for (let i = 0; i < ballCount; i += 1) {
      const wicket = i > 0 && i % 29 === 0 && wicketCount < 10;
      if (wicket) wicketCount += 1;
      const pattern = [1, 4, 0, 2, 6, 1, 0, 4, 2, 1, 6, 0];
      const runs = wicket ? 0 : pattern[i % pattern.length];
      score += runs;
      deliveries.push({
        matchId,
        seq: i + 1,
        innings: 1,
        cycle: 1,
        over: Math.floor(i / 6) + 1,
        ball: (i % 6) + 1,
        runs,
        batterRuns: runs,
        extraRuns: 0,
        legalBall: true,
        deliveryType: 'normal',
        wicket,
        dismissalType: wicket ? 'bowled' : null,
        batter: lineup[batterIndex % lineup.length],
        bowler: opponentBowler[Math.floor(i / 30) % opponentBowler.length],
        commentary: wicket
          ? `${lineup[batterIndex % lineup.length]} is bowled.`
          : runs === 6
            ? `${lineup[batterIndex % lineup.length]} launches the ball for six.`
            : runs === 4
              ? `${lineup[batterIndex % lineup.length]} finds the boundary.`
              : `${lineup[batterIndex % lineup.length]} scores ${runs} run${runs === 1 ? '' : 's'}.`,
      });
      if (wicket) batterIndex += 1;
    }
    await Ball.insertMany(deliveries);
  }
}

export function bucketForRuns(runs) {
  if (runs <= 5) return '0-5';
  if (runs <= 10) return '6-10';
  return '11+';
}

export function distanceBucket(a, b) {
  const buckets = ['0-5', '6-10', '11+'];
  return Math.abs(buckets.indexOf(a) - buckets.indexOf(b));
}

export async function scoreCompletedOver(matchId, innings, over) {
  const match = await Match.findOne({ matchId });
  const balls = await Ball.find({
    matchId,
    innings,
    over,
    cycle: match?.cycle || 1,
  }).sort({ seq: 1 });
  if (balls.length < 6) return;

  const actualRuns = balls.reduce((sum, ball) => sum + ball.runs, 0);
  const actualBucket = bucketForRuns(actualRuns);
  const predictions = await Prediction.find({ matchId, innings, over, scored: false });

  await Promise.all(predictions.map(async (prediction) => {
    const distance = distanceBucket(prediction.bucket, actualBucket);
    const points = distance === 0 ? 10 : distance === 1 ? 3 : 0;
    prediction.points = points;
    prediction.scored = true;
    await prediction.save();
  }));
}

export async function getMatchState(matchId) {
  const match = await Match.findOne({ matchId });
  if (!match) return null;
  const balls = await Ball.find({ matchId }).sort({ seq: -1 }).limit(500);
  const recentCycleBalls = balls
    .filter((ball) => (ball.cycle || 1) === match.cycle && ball.innings === match.innings)
    .slice(0, 12);
  const recentBalls = recentCycleBalls;
  recentBalls.reverse();
  const allBalls = await Ball.find({ matchId }).sort({ seq: 1 });
  const inningsBalls = allBalls
    .filter((ball) => (ball.cycle || 1) === match.cycle && ball.innings === match.innings)
    .slice(0, 120)
    .filter((ball, index, deliveries) => {
      let wickets = 0;
      for (let i = 0; i <= index; i += 1) if (deliveries[i].wicket) wickets += 1;
      return wickets <= 10;
    });
  const inningsCards = [1, 2].map((inningsNumber) => {
    const deliveries = allBalls
      .filter((ball) => (ball.cycle || 1) === match.cycle && ball.innings === inningsNumber)
      .slice(0, 120);
    const limited = [];
    let wicketsSeen = 0;
    for (const ball of deliveries) {
      limited.push(ball);
      if (ball.wicket) wicketsSeen += 1;
      if (wicketsSeen >= 10) break;
    }
    const cardDeliveries = limited;
    if (!cardDeliveries.length) return null;
    const batters = new Map();
    const bowlers = new Map();
    const fallOfWickets = [];
    let cumulativeRuns = 0;
    let wicketsSeenCard = 0;
    let extras = { wides: 0, noBalls: 0, byes: 0, legByes: 0, total: 0 };
    for (const ball of cardDeliveries) {
      const batter = batters.get(ball.batter) || { name: ball.batter, runs: 0, balls: 0, fours: 0, sixes: 0, dismissed: false, dismissalText: 'Not out', bowler: null };
      if (ball.legalBall !== false) batter.balls += 1;
      const creditedRuns = ball.batterRuns ?? ball.runs ?? 0;
      batter.runs += creditedRuns;
      if (creditedRuns === 4) batter.fours += 1;
      if (creditedRuns === 6) batter.sixes += 1;
      if (ball.wicket) {
        batter.dismissed = true;
        batter.bowler = ball.bowler;
        batter.dismissalText = ball.dismissalType === 'run out'
          ? `Run out (${ball.bowler})`
          : `${ball.dismissalType || 'Caught'} b ${ball.bowler}`;
      }
      batters.set(ball.batter, batter);

      const bowler = bowlers.get(ball.bowler) || { name: ball.bowler, balls: 0, runs: 0, wickets: 0, maidens: 0 };
      if (ball.legalBall !== false) bowler.balls += 1;
      const bowlerRuns = ['bye','leg-bye'].includes(ball.deliveryType) ? 0 : (ball.runs ?? 0);
      bowler.runs += bowlerRuns;
      if (ball.wicket) bowler.wickets += 1;
      bowlers.set(ball.bowler, bowler);

      cumulativeRuns += ball.runs || 0;
      if (ball.wicket) {
        wicketsSeenCard += 1;
        fallOfWickets.push({
          wicket: wicketsSeenCard,
          runs: cumulativeRuns,
          over: `${ball.over}.${ball.ball}`,
          batter: ball.batter,
        });
      }
      const extraRuns = ball.extraRuns || 0;
      if (ball.deliveryType === 'wide') extras.wides += extraRuns;
      else if (ball.deliveryType === 'no-ball') extras.noBalls += extraRuns;
      else if (ball.deliveryType === 'bye') extras.byes += extraRuns;
      else if (ball.deliveryType === 'leg-bye') extras.legByes += extraRuns;
      extras.total = extras.wides + extras.noBalls + extras.byes + extras.legByes;
    }
    const battersRows = [...batters.values()].map((row) => ({
      ...row,
      strikeRate: row.balls ? ((row.runs * 100) / row.balls).toFixed(1) : '0.0',
      wicketText: row.dismissed ? row.dismissalText : 'Not out',
    }));
    const bowlersRows = [...bowlers.values()].map((row) => ({
      ...row,
      overs: `${Math.floor(row.balls / 6)}.${row.balls % 6}`,
      economy: row.balls ? ((row.runs * 6) / row.balls).toFixed(2) : '0.00',
    }));
    const legalBalls = cardDeliveries.filter((ball) => ball.legalBall !== false).length;
    const runs = cardDeliveries.reduce((sum, ball) => sum + ball.runs, 0);
    const wickets = cardDeliveries.filter((ball) => ball.wicket).length;
    return {
      innings: inningsNumber,
      team: inningsNumber === 1 ? match.teamA : match.teamB,
      runs,
      wickets,
      overs: `${Math.floor(legalBalls / 6)}.${legalBalls % 6}`,
      runRate: legalBalls ? ((runs * 6) / legalBalls).toFixed(2) : '0.00',
      batters: battersRows,
      bowlers: bowlersRows,
      extras,
      fallOfWickets,
    };
  }).filter(Boolean);
  const batterStats = new Map();
  for (const ball of inningsBalls) {
    const current = batterStats.get(ball.batter) || { runs: 0, balls: 0, fours: 0, sixes: 0 };
    if (ball.legalBall !== false) current.balls += 1;
    const creditedRuns = ball.batterRuns ?? ball.runs ?? 0;
    current.runs += creditedRuns;
    if (creditedRuns === 4) current.fours += 1;
    if (creditedRuns === 6) current.sixes += 1;
    batterStats.set(ball.batter, current);
  }
  const creaseNames = [match.striker, match.nonStriker].filter(Boolean);
  const creaseRows = creaseNames.map((name) => ({
    name,
    ...(batterStats.get(name) || { runs: 0, balls: 0, fours: 0, sixes: 0 }),
    strikeRate: (() => {
      const stats = batterStats.get(name);
      return stats?.balls ? ((stats.runs * 100) / stats.balls).toFixed(1) : '0.0';
    })(),
  }));
  const batterRows = creaseRows.length
    ? creaseRows
    : [...batterStats.entries()].map(([name, stats]) => ({ name, ...stats })).slice(0, 2);
  const bowlerStats = new Map();
  for (const ball of inningsBalls) {
    const current = bowlerStats.get(ball.bowler) || { runs: 0, balls: 0, wickets: 0 };
    if (ball.legalBall !== false) current.balls += 1;
    const bowlerRuns = ['bye','leg-bye'].includes(ball.deliveryType) ? 0 : (ball.runs ?? 0);
    current.runs += bowlerRuns;
    if (ball.wicket) current.wickets += 1;
    bowlerStats.set(ball.bowler, current);
  }
  const bowlerRows = [...bowlerStats.entries()]
    .map(([name, stats]) => ({
      name,
      ...stats,
      overs: `${Math.floor(stats.balls / 6)}.${stats.balls % 6}`,
      economy: stats.balls ? ((stats.runs * 6) / stats.balls).toFixed(2) : '0.00',
    }))
    .sort((a, b) => b.wickets - a.wickets || b.balls - a.balls)
    .slice(0, 2);
  if (match.currentBowler && bowlerStats.has(match.currentBowler)) {
    const current = bowlerStats.get(match.currentBowler);
    const currentRow = {
      name: match.currentBowler,
      ...current,
      overs: `${Math.floor(current.balls / 6)}.${current.balls % 6}`,
      economy: current.balls ? ((current.runs * 6) / current.balls).toFixed(2) : '0.00',
    };
    const withoutCurrent = bowlerRows.filter((row) => row.name !== match.currentBowler);
    bowlerRows.splice(0, bowlerRows.length, currentRow, ...withoutCurrent);
  }
  const runRate = match.legalBalls ? ((match.runs * 6) / match.legalBalls) : 0;
  const projected = Math.round(runRate * match.maxOvers);
  const nextOver = Math.floor(match.legalBalls / 6) + 1;
  return {
    id: match.matchId,
    name: match.name,
    teamA: match.teamA,
    teamB: match.teamB,
    status: match.status,
    tournament: match.tournament,
    venue: match.venue,
    startTime: match.startTime,
    result: match.result,
    innings: match.innings,
    partnershipRuns: match.partnershipRuns,
    partnershipBalls: match.partnershipBalls,
    inningsCards,
    squads: [
      {
        team: match.teamA,
        captain: INDIA_PLAYERS.find((player) => player.isCaptain)?.name,
        viceCaptain: INDIA_PLAYERS.find((player) => player.isViceCaptain)?.name,
        players: INDIA_PLAYERS,
        playingXi: INDIA_PLAYERS.filter((player) => player.isPlaying),
        reserves: INDIA_PLAYERS.filter((player) => !player.isPlaying),
      },
      {
        team: match.teamB,
        captain: AUSTRALIA_PLAYERS.find((player) => player.isCaptain)?.name,
        viceCaptain: AUSTRALIA_PLAYERS.find((player) => player.isViceCaptain)?.name,
        players: AUSTRALIA_PLAYERS,
        playingXi: AUSTRALIA_PLAYERS.filter((player) => player.isPlaying),
        reserves: AUSTRALIA_PLAYERS.filter((player) => !player.isPlaying),
      },
    ],
    series: {
      name: 'India Tour of Australia - T20 Demo Series',
      format: 'T20',
      matches: 5,
      results: [
        { match: '1st T20', result: 'Live now', date: 'Today', status: 'live' },
        { match: '2nd T20', result: 'Upcoming', date: 'To be announced', status: 'upcoming' },
        { match: '3rd T20', result: 'Upcoming', date: 'To be announced', status: 'upcoming' },
        { match: '4th T20', result: 'Upcoming', date: 'To be announced', status: 'upcoming' },
        { match: '5th T20', result: 'Upcoming', date: 'To be announced', status: 'upcoming' },
      ],
      standings: [
        { team: 'India', played: 0, won: 0, lost: 0, points: 0 },
        { team: 'Australia', played: 0, won: 0, lost: 0, points: 0 },
      ],
    },
    score: match.runs,
    wickets: match.wickets,
    overs: `${Math.floor(match.legalBalls / 6)}.${match.legalBalls % 6}`,
    legalBalls: match.legalBalls,
    runRate: match.legalBalls ? ((match.runs * 6) / match.legalBalls).toFixed(2) : '0.00',
    projected,
    nextOver,
    batters: batterRows,
    bowlers: bowlerRows,
    battingTeam: match.innings % 2 === 1 ? match.teamA : match.teamB,
    bowlingTeam: match.innings % 2 === 1 ? match.teamB : match.teamA,
    striker: match.striker,
    nonStriker: match.nonStriker,
    dismissed: match.dismissed,
    currentBowler: match.currentBowler,
    firstInningsScore: match.firstInningsScore,
    target: match.innings === 2 ? match.firstInningsScore + 1 : null,
    partnershipRuns: match.partnershipRuns,
    partnershipBalls: match.partnershipBalls,
    recentBalls,
  };
}

export async function deliverBall(matchId) {
  const match = await ensureDemoMatch();
  const expectedLineup = match.innings === 1 ? INDIA_LINEUP : AUSTRALIA_LINEUP;
  const staleLineup = !Array.isArray(match.battingLineup) ||
    match.battingLineup.length !== expectedLineup.length ||
    expectedLineup.some((name) => !match.battingLineup.includes(name));
  if (staleLineup) {
    match.battingLineup = expectedLineup;
    match.striker = expectedLineup[0];
    match.nonStriker = expectedLineup[1];
    match.nextBatterIndex = 2;
    match.dismissed = [];
    match.partnershipRuns = 0;
    match.partnershipBalls = 0;
  }
  if (!match.striker || !match.nonStriker || !match.battingLineup?.length) {
    const lineup = match.innings === 1 ? INDIA_LINEUP : AUSTRALIA_LINEUP;
    match.battingLineup = lineup;
    match.striker = lineup[0];
    match.nonStriker = lineup[1];
    match.nextBatterIndex = 2;
    match.dismissed = [];
    match.partnershipRuns = 0;
    match.partnershipBalls = 0;
    match.partnershipRuns = 0;
    match.partnershipBalls = 0;
  }
  if (!match.currentBowler) {
    match.currentBowler = match.innings === 1 ? AUSTRALIA_BOWLERS[0] : INDIA_BOWLERS[0];
  }
  const over = Math.floor(match.legalBalls / 6) + 1;
  const ballInOver = (match.legalBalls % 6) + 1;
  const inningsNumber = match.innings;
  const seq = match.lastSeq + 1;
  const batter = match.striker;
  let bowler = match.currentBowler;
  if (!bowler) bowler = match.innings === 1 ? AUSTRALIA_BOWLERS[0] : INDIA_BOWLERS[0];

  const roll = Math.random();
  let deliveryType = 'normal';
  let batterRuns = 0;
  let extraRuns = 0;
  let wicket = false;
  let dismissalType = null;

  const extraRoll = Math.random();
  if (extraRoll < 0.035) {
    deliveryType = 'wide';
    extraRuns = 1;
  } else if (extraRoll < 0.065) {
    deliveryType = 'no-ball';
    extraRuns = 1;
  } else if (extraRoll < 0.075) {
    deliveryType = 'bye';
    extraRuns = Math.random() < 0.5 ? 1 : 4;
  } else if (extraRoll < 0.085) {
    deliveryType = 'leg-bye';
    extraRuns = Math.random() < 0.5 ? 1 : 2;
  } else {
    const runRoll = Math.random();
    batterRuns = runRoll < 0.28 ? 0 : runRoll < 0.48 ? 1 : runRoll < 0.68 ? 2 : runRoll < 0.84 ? 4 : runRoll < 0.96 ? 6 : 0;
    wicket = runRoll >= 0.96;
    if (wicket) {
      dismissalType = Math.random() < 0.15 ? 'run out' : 'bowled';
    }
  }

  const runs = batterRuns + extraRuns;
  const legalBall = !['wide', 'no-ball'].includes(deliveryType);
  const display = wicket ? 'W' : String(runs);
  const commentary = wicket
    ? `${batter} is ${dismissalType}! ${bowler} is involved in the ${over}th over.`
    : deliveryType === 'wide'
      ? `Wide delivery from ${bowler}. One extra added.`
      : deliveryType === 'no-ball'
        ? `No ball from ${bowler}. One extra added.`
        : deliveryType === 'bye'
          ? `Byes signaled. ${extraRuns} extra${extraRuns === 1 ? '' : 's'} added.`
          : deliveryType === 'leg-bye'
            ? `Leg byes signaled. ${extraRuns} extra${extraRuns === 1 ? '' : 's'} added.`
            : runs === 6
      ? `Huge hit! ${batter} launches ${bowler} over the boundary for six.`
      : runs === 4
        ? `Four! ${batter} finds the gap and the ball races away.`
        : runs === 0
          ? `${bowler} beats the bat. No run.`
          : `${batter} picks up ${runs} run${runs === 1 ? '' : 's'} from ${bowler}.`;

  const ball = await Ball.create({
    matchId,
    seq,
    innings: inningsNumber,
    cycle: match.cycle,
    over,
    ball: ballInOver,
    runs,
    wicket,
    batter,
    bowler,
    commentary,
    legalBall,
    deliveryType,
    batterRuns,
    extraRuns,
    dismissalType,
  });

  generateBallCommentary(ball).then(async (aiCommentary) => {
    if (!aiCommentary) return;
    await Ball.updateOne(
      { _id: ball._id },
      { $set: { commentary: aiCommentary } }
    );
  }).catch((error) => console.error('Ball commentary generation failed:', error.message));

  match.lastSeq = seq;
  if (legalBall) match.legalBalls += 1;
  match.runs += runs;
  if (legalBall) match.partnershipBalls += 1;
  if (deliveryType === 'wide') match.extras.wides += extraRuns;
  if (deliveryType === 'no-ball') match.extras.noBalls += extraRuns;
  if (deliveryType === 'bye') match.extras.byes += extraRuns;
  if (deliveryType === 'leg-bye') match.extras.legByes += extraRuns;
  if (wicket) {
    match.wickets += 1;
    match.partnershipRuns = 0;
    match.partnershipBalls = 0;
    if (match.striker) match.dismissed = [...new Set([...(match.dismissed || []), match.striker])];
    if (match.wickets < match.maxWickets && match.nextBatterIndex < (match.battingLineup?.length || 11)) {
      match.striker = match.battingLineup[match.nextBatterIndex];
      match.nextBatterIndex += 1;
    } else {
      match.striker = '';
    }
  } else {
    match.partnershipRuns += runs;
  }
  if (!wicket && batterRuns % 2 === 1) {
    [match.striker, match.nonStriker] = [match.nonStriker, match.striker];
  }

  const completedOver = match.legalBalls % 6 === 0;
  if (completedOver) {
    [match.striker, match.nonStriker] = [match.nonStriker, match.striker];
    const bowlers = match.innings === 1 ? AUSTRALIA_BOWLERS : INDIA_BOWLERS;
    const currentIndex = bowlers.indexOf(match.currentBowler);
    match.currentBowler = bowlers[(currentIndex + 1) % bowlers.length];
  }
  await match.save();

  if (completedOver) {
    await scoreCompletedOver(matchId, match.innings, over);
  }

  const inningsComplete =
    match.legalBalls >= match.maxOvers * 6 ||
    match.wickets >= match.maxWickets ||
    (match.innings === 2 && match.runs >= match.firstInningsScore + 1);

  if (inningsComplete) {
    if (match.innings === 1) {
      match.firstInningsScore = match.runs;
      match.innings = 2;
      match.legalBalls = 0;
      match.runs = 0;
      match.wickets = 0;
      const lineup = AUSTRALIA_LINEUP;
      match.battingLineup = lineup;
      match.striker = lineup[0];
      match.nonStriker = lineup[1];
      match.nextBatterIndex = 2;
      match.dismissed = [];
      match.partnershipRuns = 0;
      match.partnershipBalls = 0;
      match.currentBowler = INDIA_BOWLERS[0];
    } else {
      match.cycle += 1;
      match.innings = 1;
      match.legalBalls = 0;
      match.runs = 0;
      match.wickets = 0;
      match.firstInningsScore = 0;
      const lineup = INDIA_LINEUP;
      match.battingLineup = lineup;
      match.striker = lineup[0];
      match.nonStriker = lineup[1];
      match.nextBatterIndex = 2;
      match.dismissed = [];
      match.partnershipRuns = 0;
      match.partnershipBalls = 0;
      match.currentBowler = AUSTRALIA_BOWLERS[0];
    }
    match.status = 'live';
    await match.save();
  }

  return {
    ...ball.toObject(),
    type: 'ball',
    display,
    striker: match.striker,
    nonStriker: match.nonStriker,
    dismissed: match.dismissed,
    currentBowler: match.currentBowler,
    innings: match.innings,
  };
}
