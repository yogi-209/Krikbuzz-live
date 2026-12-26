import mongoose from 'mongoose';

const quizAnswerSchema = new mongoose.Schema({
  matchId: { type: String, required: true, index: true },
  userId: { type: mongoose.Schema.Types.ObjectId, required: true, index: true },
  userName: { type: String, required: true },
  quizId: { type: String, required: true },
  answer: { type: String, required: true },
  correct: { type: Boolean, default: false },
  points: { type: Number, default: 0 },
}, { timestamps: true });

quizAnswerSchema.index({ matchId: 1, quizId: 1, userId: 1 }, { unique: true });

export default mongoose.model('QuizAnswer', quizAnswerSchema);
