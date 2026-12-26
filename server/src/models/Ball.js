import mongoose from 'mongoose';

const ballSchema = new mongoose.Schema({
  matchId: { type: String, required: true, index: true },
  seq: { type: Number, required: true },
  innings: { type: Number, required: true },
  over: { type: Number, required: true },
  ball: { type: Number, required: true },
  runs: { type: Number, required: true, min: 0 },
  wicket: { type: Boolean, default: false },
  batter: { type: String, required: true },
  bowler: { type: String, required: true },
  commentary: { type: String, required: true },
  timestamp: { type: Date, default: Date.now },
  cycle: { type: Number, default: 1, index: true },
  legalBall: { type: Boolean, default: true },
  deliveryType: { type: String, enum: ['normal','wide','no-ball','bye','leg-bye','run-out'], default: 'normal' },
  batterRuns: { type: Number, default: 0, min: 0 },
  extraRuns: { type: Number, default: 0, min: 0 },
  dismissalType: { type: String, default: null },
  fielder: { type: String, default: null },
}, { timestamps: true });

ballSchema.index({ matchId: 1, seq: 1 }, { unique: true });

export default mongoose.model('Ball', ballSchema);
