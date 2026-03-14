import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IMessage {
    role: 'user' | 'assistant';
    content: string;
    timestamp: Date;
    emotionAnalysis?: {
        sentiment: number;
        emotions: { [key: string]: number };
        keywords: string[];
        recommendations?: string[];
    };
}

export interface IChatHistory extends Document {
    userId: mongoose.Types.ObjectId;
    sessionId: string;
    messages: IMessage[];
    summary?: string;
    overallSentiment?: number;
    createdAt: Date;
    updatedAt: Date;
}

const MessageSchema = new Schema<IMessage>(
    {
        role: {
            type: String,
            enum: ['user', 'assistant'],
            required: true,
        },
        content: {
            type: String,
            required: true,
        },
        timestamp: {
            type: Date,
            default: Date.now,
        },
        emotionAnalysis: {
            sentiment: { type: Number },
            emotions: { type: Map, of: Number },
            keywords: [{ type: String }],
            recommendations: [{ type: String }],
        },
    },
    { _id: false }
);

const ChatHistorySchema = new Schema<IChatHistory>(
    {
        userId: {
            type: Schema.Types.ObjectId,
            ref: 'User',
            required: true,
            index: true,
        },
        sessionId: {
            type: String,
            required: true,
            unique: true,
        },
        messages: [MessageSchema],
        summary: {
            type: String,
        },
        overallSentiment: {
            type: Number,
            min: -1,
            max: 1,
        },
    },
    {
        timestamps: true,
    }
);

// Create compound index for efficient queries
ChatHistorySchema.index({ userId: 1, createdAt: -1 });
ChatHistorySchema.index({ sessionId: 1 });

const ChatHistory: Model<IChatHistory> =
    mongoose.models.ChatHistory || mongoose.model<IChatHistory>('ChatHistory', ChatHistorySchema);

export default ChatHistory;
