import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IJournalEntry extends Document {
    userId: mongoose.Types.ObjectId;
    title: string;
    content: string;
    mood: 'great' | 'good' | 'okay' | 'low' | 'struggling' | '';
    tags: string[];
    aiScanned: boolean;
    sentiment: number | null;
    dominantEmotion: string;
    createdAt: Date;
    updatedAt: Date;
}

const JournalEntrySchema = new Schema<IJournalEntry>(
    {
        userId: {
            type: Schema.Types.ObjectId,
            ref: 'User',
            required: true,
            index: true,
        },
        title: {
            type: String,
            default: '',
            maxlength: 120,
            trim: true,
        },
        content: {
            type: String,
            required: true,
            maxlength: 5000,
        },
        mood: {
            type: String,
            enum: ['great', 'good', 'okay', 'low', 'struggling', ''],
            default: '',
        },
        tags: {
            type: [String],
            default: [],
        },
        aiScanned: {
            type: Boolean,
            default: false,
        },
        sentiment: {
            type: Number,
            default: null,
        },
        dominantEmotion: {
            type: String,
            default: '',
        },
    },
    { timestamps: true }
);

const JournalEntry: Model<IJournalEntry> =
    mongoose.models.JournalEntry ||
    mongoose.model<IJournalEntry>('JournalEntry', JournalEntrySchema);

export default JournalEntry;
