import express from "express";
import { getFeedPosts, getUserPosts, likePost } from "../controllers/posts.js";
import { verifyToken } from "../middleware/auth.js";
import Post from "../models/Post.js";
import User from "../models/User.js";

const router = express.Router();

/* READ */
router.get("/", verifyToken, getFeedPosts);
router.get("/:userId/posts", verifyToken, getUserPosts);

/* UPDATE */
router.patch("/:id/like", verifyToken, likePost);
router.post("/:id/comments", verifyToken, async (req, res) => {
  const text = req.body.text;
  if (typeof text !== "string" || !text.trim() || text.length > 500) return res.sendStatus(400);
  try {
    const author = await User.findById(req.user.id).select("firstName lastName");
    const comment = author.firstName + " " + author.lastName + ": " + text.trim();
    const post = await Post.findByIdAndUpdate(req.params.id, { $push: { comments: comment } }, { new: true });
    if (!post) return res.sendStatus(404);
    res.json(post);
  } catch { res.sendStatus(400); }
});

router.patch("/:id/reaction", verifyToken, async (req, res) => {
  const { emoji } = req.body;
  if (!["🔥", "😍", "😱", "😂", "❤️", ""].includes(emoji)) return res.sendStatus(400);
  const key = "reactions." + req.user.id;
  try {
    const update = emoji ? { $set: { [key]: emoji } } : { $unset: { [key]: 1 } };
    const post = await Post.findByIdAndUpdate(req.params.id, update, { new: true });
    if (!post) return res.sendStatus(404);
    res.json(post);
  } catch { res.sendStatus(400); }
});

export default router;
