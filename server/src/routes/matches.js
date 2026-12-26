import { Router } from 'express';
import Match from '../models/Match.js';
import Ball from '../models/Ball.js';
import Prediction from '../models/Prediction.js';
import Chat from '../models/Chat.js';
import QuizAnswer from '../models/QuizAnswer.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { ensureDemoMatch, ensureFixtureMatches, getMatchState, deliverBall } from '../services/matchService.js';
import { answerMatchQuestion, moderateChat } from '../services/aiService.js';

const router = Router();
const chatWindows = new Map();
let fanoutHandler = null;

export function setFanoutHandler(handler) {
  fanoutHandler = handler;
}

router.get('/matches', async (req, res) => {
  await ensureDemoMatch();
  await ensureFixtureMatches();
  const matches = await Match.find().sort({ updatedAt: -1 }).limit(20);
  res.json(await Promise.all(matches.map((match) => getMatchState(match.matchId))));
});

router.get('/matches/:id', async (req, res) => {
  const state = await getMatchState(req.params.id);
  if (!state) return res.status(404).json({ error: 'Match not found' });
  res.json(state);
});

router.get('/matches/:id/scorecard', async (req, res) => {
  const state = await getMatchState(req.params.id);
  if (!state) return res.status(404).json({ error: 'Match not found' });
  res.json({
    matchId: state.id,
    name: state.name,
    status: state.status,
    currentInnings: state.innings,
    inningsCards: Array.isArray(state.inningsCards) ? state.inningsCards : [],
  });
});

router.get('/matches/:id/balls', async (req, res) => {
  const since = Number.parseInt(req.query.since || '0', 10);
  const balls = await Ball.find({
    matchId: req.params.id,
    seq: { $gt: Number.isFinite(since) ? since : 0 },
  }).sort({ seq: 1 }).limit(1000);
  res.json({ balls: balls.map((ball) => ({ ...ball.toObject(), type: 'ball', display: ball.wicket ? 'W' : String(ball.runs) })) });
});

router.post('/matches/:id/predictions', requireAuth, async (req, res) => {
  const match = await Match.findOne({ matchId: req.params.id });
  if (!match) return res.status(404).json({ error: 'Match not found' });
  const { innings, over, bucket } = req.body || {};
  if (!Number.isInteger(innings) || !Number.isInteger(over) || !['0-5', '6-10', '11+'].includes(bucket)) {
    return res.status(400).json({ error: 'innings, over and bucket are required' });
  }

  const currentOver = Math.floor(match.legalBalls / 6) + 1;
  if (over <= 0 || innings !== match.innings || over <= currentOver - 1) {
    return res.status(409).json({ error: 'That over is already locked' });
  }

  try {
    const prediction = await Prediction.create({
      matchId: match.matchId,
      userId: req.user._id,
      userName: req.user.name,
      innings,
      over,
      bucket,
    });
    res.status(201).json(prediction);
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ error: 'You already predicted this over' });
    throw error;
  }
});

router.get('/matches/:id/leaderboard', async (req, res) => {
  const predictionRows = await Prediction.aggregate([
    { $match: { matchId: req.params.id } },
    { $group: { _id: '$userId', name: { $last: '$userName' }, points: { $sum: '$points' } } },
  ]);
  const quizRows = await QuizAnswer.aggregate([
    { $match: { matchId: req.params.id } },
    { $group: { _id: '$userId', name: { $last: '$userName' }, points: { $sum: '$points' } } },
  ]);
  const totals = new Map();
  for (const row of [...predictionRows, ...quizRows]) {
    const current = totals.get(String(row._id)) || { name: row.name, points: 0 };
    current.points += row.points || 0;
    totals.set(String(row._id), current);
  }
  const rows = [...totals.entries()]
    .map(([id, value]) => ({ id, ...value }))
    .sort((a, b) => b.points - a.points || a.name.localeCompare(b.name))
    .slice(0, 50);
  res.json(rows.map((row, index) => ({ rank: index + 1, name: row.name, points: row.points })));
});

router.post('/matches/:id/chat', requireAuth, async (req, res) => {
  const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
  if (!text) return res.status(400).json({ error: 'Message text is required' });
  if (text.length > 500) return res.status(400).json({ error: 'Message must be 500 characters or fewer' });

  const abusive = await moderateChat(text);
  if (abusive) return res.status(422).json({ error: 'Message blocked by AI moderation' });

  const now = Date.now();
  const key = `${req.params.id}:${req.user._id}`;
  const timestamps = (chatWindows.get(key) || []).filter((time) => now - time < 10_000);
  if (timestamps.length >= 5) return res.status(429).json({ error: 'Rate limit: wait before sending another message' });
  timestamps.push(now);
  chatWindows.set(key, timestamps);

  const chat = await Chat.create({
    matchId: req.params.id,
    userId: req.user._id,
    userName: req.user.name,
    text,
  });
  const message = { type: 'chat', id: chat._id, matchId: chat.matchId, name: chat.userName, text: chat.text, timestamp: chat.timestamp };
  if (fanoutHandler) fanoutHandler(req.params.id, message);
  res.status(201).json(message);
});

router.get('/matches/:id/chat', async (req, res) => {
  const messages = await Chat.find({ matchId: req.params.id }).sort({ timestamp: -1 }).limit(50);
  res.json(messages.reverse().map((chat) => ({
    type: 'chat', id: chat._id, matchId: chat.matchId, name: chat.userName, text: chat.text, timestamp: chat.timestamp,
  })));
});

router.get('/matches/:id/quizzes', async (req, res) => {
  const state = await getMatchState(req.params.id);
  if (!state) return res.status(404).json({ error: 'Match not found' });

  const cycle = await Match.findOne({ matchId: req.params.id }).select('cycle');
  const overNumber = Math.floor(state.legalBalls / 6) + 1;
  const quizId = `demo-${cycle?.cycle || 1}-${state.innings}-${overNumber}`;
  let question;
  let options;
  let answer;
  if (state.legalBalls % 12 < 6) {
    question = 'Who is currently on strike?';
    options = [state.striker || 'Unknown', state.nonStriker || 'Unknown', 'No batter at the crease'];
    answer = state.striker || 'Unknown';
  } else {
    question = 'How many runs does the current batting team need to reach its projected 20-over score?';
    const needed = Math.max(0, state.projected - state.score);
    options = [String(needed), String(Math.max(0, needed - 10)), String(needed + 10)];
    answer = String(needed);
  }

  const questions = { quizId, question, options };
  if (req.headers.authorization) {
    try {
      const header = req.headers.authorization;
      const token = header.startsWith('Bearer ') ? header.slice(7) : '';
      if (token) {
        const { verifyToken } = await import('../utils/token.js');
        const payload = verifyToken(token);
        const existing = await QuizAnswer.findOne({ matchId: req.params.id, quizId, userId: payload.id });
        questions.answered = Boolean(existing);
        questions.correct = existing?.correct || null;
      }
    } catch {}
  }
  res.json(questions);
});

router.post('/matches/:id/quizzes/answer', requireAuth, async (req, res) => {
  const state = await getMatchState(req.params.id);
  if (!state) return res.status(404).json({ error: 'Match not found' });
  const { quizId, answer } = req.body || {};
  if (!quizId || typeof answer !== 'string') return res.status(400).json({ error: 'quizId and answer are required' });

  const cycle = await Match.findOne({ matchId: req.params.id }).select('cycle');
  const overNumber = Math.floor(state.legalBalls / 6) + 1;
  const currentQuizId = `demo-${cycle?.cycle || 1}-${state.innings}-${overNumber}`;
  if (quizId !== currentQuizId) return res.status(409).json({ error: 'This quiz is no longer active' });

  let correctAnswer;
  if (state.legalBalls % 12 < 6) {
    correctAnswer = state.striker || 'Unknown';
  } else {
    correctAnswer = String(Math.max(0, state.projected - state.score));
  }
  const correct = answer === correctAnswer;

  try {
    const result = await QuizAnswer.create({
      matchId: req.params.id,
      userId: req.user._id,
      userName: req.user.name,
      quizId,
      answer,
      correct,
      points: correct ? 5 : 0,
    });
    res.status(201).json({ correct, correctAnswer, points: result.points });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ error: 'You already answered this quiz' });
    throw error;
  }
});

router.post('/matches/:id/ask', async (req, res) => {
  const question = typeof req.body?.question === 'string' ? req.body.question.trim() : '';
  if (!question) return res.status(400).json({ error: 'Question is required' });

  const balls = await Ball.find({ matchId: req.params.id });
  if (!balls.length) return res.json({ answer: 'No ball data is available yet, so I cannot answer that.' });
  const state = await getMatchState(req.params.id);
  const context = {
    match: {
      id: req.params.id,
      name: state.name,
      score: state.score,
      wickets: state.wickets,
      overs: state.overs,
      innings: state.innings,
      runRate: state.runRate,
    },
    balls: balls.map((ball) => ({
      innings: ball.innings,
      over: ball.over,
      ball: ball.ball,
      batter: ball.batter,
      bowler: ball.bowler,
      runs: ball.runs,
      wicket: ball.wicket,
    })),
  };

  const lower = question.toLowerCase();
  if (/(top scorer|most runs|highest scorer|who scored)/.test(lower)) {
    const totals = new Map();
    for (const ball of balls) totals.set(ball.batter, (totals.get(ball.batter) || 0) + ball.runs);
    const [name, runs] = [...totals.entries()].sort((a, b) => b[1] - a[1])[0];
    return res.json({ answer: `${name} is the top scorer with ${runs} runs from the stored ball data.` });
  }
  if (/(score|runs|wickets|rate|overs)/.test(lower)) {
    const state = await getMatchState(req.params.id);
    return res.json({ answer: `The stored score is ${state.score}/${state.wickets} after ${state.overs} overs, with a run rate of ${state.runRate}.` });
  }
  if (/wicket|out|dismiss/.test(lower)) {
    const wickets = balls.filter((ball) => ball.wicket);
    if (!wickets.length) return res.json({ answer: 'No wickets have fallen in the stored ball data.' });
    return res.json({ answer: `${wickets.length} wicket${wickets.length === 1 ? '' : 's'} have fallen; the latest was ${wickets.at(-1).batter}.` });
  }
  if (/currently batting|at the crease|striker|non-striker/.test(lower)) {
    return res.json({ answer: `${state.striker} is on strike and ${state.nonStriker} is the non-striker.` });
  }
  if (/sixes|sixers|6s/.test(lower)) {
    const sixes = balls.filter((ball) => ball.runs === 6).length;
    return res.json({ answer: `${sixes} six${sixes === 1 ? '' : 'es'} have been hit in the stored delivery data.` });
  }
  if (/target|chase|need.*win/.test(lower)) {
    return res.json({ answer: state.target ? `The current target is ${state.target}.` : 'There is no target yet because the first innings is still in progress.' });
  }
  if (/leading wicket|most wickets|wicket-taker|highest wicket/.test(lower)) {
    const wickets = new Map();
    for (const ball of balls) if (ball.wicket) wickets.set(ball.bowler, (wickets.get(ball.bowler) || 0) + 1);
    const leading = [...wickets.entries()].sort((a, b) => b[1] - a[1])[0];
    return res.json({ answer: leading ? `${leading[0]} is the leading wicket-taker with ${leading[1]} wicket${leading[1] === 1 ? '' : 's'}.` : 'No bowler has taken a wicket in the stored delivery data.' });
  }
  const aiAnswer = await answerMatchQuestion(question, context);
  if (aiAnswer) return res.json({ answer: aiAnswer });
  return res.json({ answer: 'I can only answer from stored score, scorer, run rate, over, and wicket data. I do not have enough verified data for that question.' });
});

router.post('/matches/:id/simulate', requireAuth, requireRole('admin'), async (req, res) => {
  const match = await ensureDemoMatch();
  if (req.params.id !== match.matchId) return res.status(404).json({ error: 'Match not found' });
  const ball = await deliverBall(match.matchId);
  res.status(201).json({ ball });
});

export default router;
