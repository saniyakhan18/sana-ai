import mongoose, { Schema, Document } from "mongoose";
export interface IConversation extends Document {
  title: string;
  createdAt: Date;
  updatedAt: Date;
}
const conversationSchema = new Schema<IConversation>(
  { title: { type: String, default: "New Chat" } },
  { timestamps: true },
);
export const Conversation = mongoose.model<IConversation>(
  "Conversation",
  conversationSchema,
);
