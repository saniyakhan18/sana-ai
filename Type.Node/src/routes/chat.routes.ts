import { Router } from "express";
import chatController from "../controllers/chat.controller.js";
const router = Router();
router.post("/send", chatController.sendMessage);
export default router;
