
import mongoose, { Types } from "mongoose";
import { Conversation } from "../models/conversation.model.js";
import { Message, ChatRole } from "../models/message.model.js";

class ChatRepository {

    // Create New Conversation
    async createConversation() {
        return await Conversation.create({
            title: "New Chat"
        });
    }

    // Find Conversation
    async findConversation(id: string) {
        if (!mongoose.isValidObjectId(id)) {
            return null;
        }

        return await Conversation.findById(id);
    }

    // Get Previous Messages
    async getMessages(
        conversationId: Types.ObjectId,
        limit: number = 20
    ) {
        const messages = await Message.find({
            conversationId
        })
            .sort({ createdAt: -1 })
            .limit(limit)
            .exec();

        // Oldest to newest
        return messages.reverse();
    }

    // Save Message
    async saveMessage(
        conversationId: Types.ObjectId,
        role: ChatRole,
        content: string
    ) {
        return await Message.create({
            conversationId,
            role,
            content
        });
    }
}

export default new ChatRepository();
