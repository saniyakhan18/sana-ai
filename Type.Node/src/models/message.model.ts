import mongoose, { Schema, Document, Types } from "mongoose";
export type ChatRole = "user" | "model";
export interface IMessage extends Document {
  conversationId: Types.ObjectId;
  role: ChatRole;
  content: string;
  createdAt: Date;
}
const messageSchema = new Schema<IMessage>(
  {
    conversationId: {
      type: Schema.Types.ObjectId,
      ref: "Conversation",
      required: true,
      index: true,
    },
    role: { type: String, enum: ["user", "model"], required: true },
    content: { type: String, required: true },
  },
  { timestamps: true },
);
export const Message = mongoose.model<IMessage>("Message", messageSchema);
