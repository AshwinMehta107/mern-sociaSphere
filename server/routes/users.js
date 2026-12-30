import express from "express";
import {
  getUser,
  getUserFriends,
  addRemoveFriend,
} from "../controllers/users.js";
import { verifyToken } from "../middleware/auth.js";
import User from "../models/User.js";
import mongoose from "mongoose";

const router = express.Router();

/* READ */
router.get("/", verifyToken, async (req, res) => {
  try {
    res.json(await User.find({ _id: { $ne: req.user.id } }).select("firstName lastName picturePath occupation"));
  } catch { res.sendStatus(500); }
});

const Message = mongoose.model("Message", new mongoose.Schema({
  sender: String, recipient: String, text: String,
}, { timestamps: true }));

router.get("/:id/messages", verifyToken, async (req, res) => {
  const me = req.user.id, other = req.params.id;
  try {
    const messages = await Message.find({ $or: [
      { sender: me, recipient: other }, { sender: other, recipient: me },
    ] }).sort({ createdAt: -1 }).limit(100);
    res.json(messages.reverse());
  } catch { res.sendStatus(500); }
});

router.post("/:id/messages", verifyToken, async (req, res) => {
  const text = req.body.text;
  if (typeof text !== "string" || !text.trim() || text.length > 1000) return res.sendStatus(400);
  try {
    if (!await User.exists({ _id: req.params.id })) return res.sendStatus(404);
    res.status(201).json(await Message.create({
      sender: req.user.id, recipient: req.params.id, text: text.trim(),
    }));
  } catch { res.sendStatus(400); }
});
router.get("/:id", verifyToken, getUser);
router.get("/:id/friends", verifyToken, getUserFriends);

/* UPDATE */
router.patch("/:id/:friendId", verifyToken, addRemoveFriend);

export default router;
