import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IEmotionScore {
    timestamp: Date;
    score: number;
    emotion: string;
    intensity: number;
}

export interface IVocabularyMetrics {
    timestamp: Date;
    uniqueWords: number;
    emotionalWords: number;
    richnessScore: number;
    negativeRepetition: number;
}

export interface IFacialMetrics {
    timestamp: Date;
    dominantEmotion: string;
    expressionVariability: number;
    neutralDominance: number;
    emotionalResponsiveness: number;
}

export interface IMentalHistory extends Document {
    userId: mongoose.Types.ObjectId;
    emotionalScores: IEmotionScore[];
    vocabularyRichnessMetrics: IVocabularyMetrics[];
    facialExpressionMetrics: IFacialMetrics[];
    createdAt: Date;
    updatedAt: Date;
}

const EmotionScoreSchema = new Schema<IEmotionScore>(
    {
        timestamp: { type: Date, default: Date.now },
        score: { type: Number, required: true, min: -1, max: 1 },
        emotion: { type: String, required: true },
        intensity: { type: Number, required: true, min: 0, max: 1 },
    },
    { _id: false }
);

const VocabularyMetricsSchema = new Schema<IVocabularyMetrics>(
    {
        timestamp: { type: Date, default: Date.now },
        uniqueWords: { type: Number, required: true },
        emotionalWords: { type: Number, required: true },
        richnessScore: { type: Number, required: true, min: 0, max: 1 },
        negativeRepetition: { type: Number, required: true, min: 0 },
    },
    { _id: false }
);

const FacialMetricsSchema = new Schema<IFacialMetrics>(
    {
        timestamp: { type: Date, default: Date.now },
        dominantEmotion: { type: String, required: true },
        expressionVariability: { type: Number, required: true, min: 0, max: 1 },
        neutralDominance: { type: Number, required: true, min: 0, max: 1 },
        emotionalResponsiveness: { type: Number, required: true, min: 0, max: 1 },
    },
    { _id: false }
);

const MentalHistorySchema = new Schema<IMentalHistory>(
    {
        userId: {
            type: Schema.Types.ObjectId,
            ref: 'User',
            required: true,
            index: true,
        },
        emotionalScores: [EmotionScoreSchema],
        vocabularyRichnessMetrics: [VocabularyMetricsSchema],
        facialExpressionMetrics: [FacialMetricsSchema],
    },
    {
        timestamps: true,
    }
);

// Create compound index for efficient queries
MentalHistorySchema.index({ userId: 1, createdAt: -1 });

const MentalHistory: Model<IMentalHistory> =
    mongoose.models.MentalHistory || mongoose.model<IMentalHistory>('MentalHistory', MentalHistorySchema);

export default MentalHistory;
