
import { Request, Response } from "express";
import chatService from "../services/chat.service.js";

class ChatController {

    async sendMessage(
        req: Request,
        res: Response
    ): Promise<void> {

        try {

            const { message, conversationId } = req.body;

            if (
                typeof message !== "string" ||
                !message.trim()
            ) {
                res.status(400).json({
                    success: false,
                    message: "Message is required"
                });
                return;
            }

            if (
                conversationId !== undefined &&
                typeof conversationId !== "string"
            ) {
                res.status(400).json({
                    success: false,
                    message: "Invalid conversation ID"
                });
                return;
            }

            const result = await chatService.sendMessage(
                message.trim(),
                conversationId
            );

            res.status(200).json({
                success: true,
                data: result
            });

        } catch (error) {

            console.error("Chat Controller Error:", error);

            const errorMessage = error instanceof Error
                ? error.message
                : "Internal Server Error";

            if (errorMessage === "Conversation not found") {
                res.status(404).json({
                    success: false,
                    message: errorMessage
                });
                return;
            }

            res.status(500).json({
                success: false,
                message: "Unable to generate AI response"
            });
        }
    }
}

export default new ChatController();
