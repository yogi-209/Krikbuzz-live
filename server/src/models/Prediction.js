import mongoose from 'mongoose';

const predictionSchema = new mongoose.Schema({
  matchId: { type: String, required: true, index: true },
  userId: { type: mongoose.Schema.Types.ObjectId, required: true, index: true },
  userName: { type: String, required: true },
  innings: { type: Number, required: true },
  over: { type: Number, required: true },
  bucket: { type: String, enum: ['0-5', '6-10', '11+'], required: true },
  points: { type: Number, default: 0 },
  scored: { type: Boolean, default: false },
}, { timestamps: true });

predictionSchema.index({ matchId: 1, innings: 1, over: 1, userId: 1 }, { unique: true });

export default mongoose.model('Prediction', predictionSchema);
