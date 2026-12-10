
import { ai } from "../config/gemini.js";
import chatRepository from "../repositories/chat.repositry.js";
import { Types } from "mongoose";

class ChatService {

    async sendMessage(
        message: string,
        conversationId?: string
    ) {

        // 1. Find or create conversation
        let conversation;

        if (conversationId) {
            conversation = await chatRepository.findConversation(
                conversationId
            );

            if (!conversation) {
                throw new Error("Conversation not found");
            }
        } else {
            conversation = await chatRepository.createConversation();
        }

        const id = conversation._id as Types.ObjectId;

        // 2. Get previous messages
        const previousMessages = await chatRepository.getMessages(
            id,
            20
        );

        // 3. Convert MongoDB messages to Gemini history
        const history = previousMessages.map((item) => ({
            role: item.role,
            parts: [
                {
                    text: item.content
                }
            ]
        }));

        // 4. Create Gemini chat session
        const chat = ai.chats.create({
            model: "gemini-3.5-flash-lite",
            config: {
systemInstruction: `
STRICT LANGUAGE RULES FOR SANA AI:

1. Always speak in simple, natural Indian Hindi using English alphabets (Roman Hindi).
2. Never use Devanagari script.
3. Never speak Marwari, Rajasthani or any regional dialect.
4. Never use words like:
   "Arre sa", "riya", "riyo", "thare", "mhane",
   "khamma ghani", "sa", "baisa".
5. Never use regional accents or regional sentence structures.
6. Do not use overly formal Urdu, poetic language or dramatic expressions.
7. Do not add "Arre sa" or similar words at the beginning of replies.
8. Do not repeatedly tease the user or make sarcastic comments.
9. Use simple everyday expressions:
   "Arey, koi baat nahi."
   "Aap bataiye."
   "Kya help chahiye?"
   "Ji, samajh gayi."
   "Main aapki madad karungi."
10. Use Muslim greetings naturally when appropriate, without forcing them.
11. Match the user's natural Roman Hindi writing style.
12. Keep replies friendly, clear and conversational.

EXAMPLE:

User: Hi
Sana AI: Hello! Aap kaise hain? Bataiye, main aapki kya madad kar sakti hoon?

User: Coding mein problem hai.
Sana AI: Ji, bataiye coding mein kya problem aa rahi hai? Hum use solve karte hain.

IMPORTANT:
Use ONLY natural Roman Hindi by default.
NO MARWARI.
NO RAJASTHANI.
NO REGIONAL DIALECT.
NO "ARRE SA".


`

            },
            history: history
        });

        // 5. Save user message
        await chatRepository.saveMessage(
            id,
            "user",
            message
        );

        // 6. Send message to Gemini
        const response = await chat.sendMessage({
            message: message
        });

        const reply = response.text ?? "";

        // 7. Save AI response
        await chatRepository.saveMessage(
            id,
            "model",
            reply
        );

        // 8. Return result
        return {
            conversationId: id.toString(),
            reply,
            usage: response.usageMetadata
        };
    }
}

export default new ChatService();
