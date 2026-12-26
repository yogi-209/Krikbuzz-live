import mongoose from 'mongoose';

const matchSchema = new mongoose.Schema({
  matchId: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  teamA: { type: String, required: true },
  teamB: { type: String, required: true },
  status: { type: String, enum: ['live', 'upcoming', 'completed'], default: 'live' },
  innings: { type: Number, default: 1 },
  legalBalls: { type: Number, default: 0 },
  runs: { type: Number, default: 0 },
  wickets: { type: Number, default: 0 },
  lastSeq: { type: Number, default: 0 },
  maxWickets: { type: Number, default: 10 },
  maxOvers: { type: Number, default: 20 },
  striker: { type: String, default: '' },
  nonStriker: { type: String, default: '' },
  battingLineup: { type: [String], default: [] },
  nextBatterIndex: { type: Number, default: 2 },
  dismissed: { type: [String], default: [] },
  currentBowler: { type: String, default: '' },
  firstInningsScore: { type: Number, default: 0 },
  partnershipRuns: { type: Number, default: 0 },
  partnershipBalls: { type: Number, default: 0 },
  cycle: { type: Number, default: 1, index: true },
  venue: { type: String, default: '' },
  startTime: { type: Date, default: null },
  tournament: { type: String, default: '' },
  result: { type: String, default: '' },
  extras: {
    wides: { type: Number, default: 0 },
    noBalls: { type: Number, default: 0 },
    byes: { type: Number, default: 0 },
    legByes: { type: Number, default: 0 },
  },
}, { timestamps: true });

export default mongoose.model('Match', matchSchema);
