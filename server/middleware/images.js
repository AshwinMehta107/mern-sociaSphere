import multer from "multer";
import mongoose from "mongoose";
import { randomUUID } from "node:crypto";

// Store new images separately so feed queries never return image bytes.
const Image = mongoose.model("SocialImage", new mongoose.Schema({
  _id: String,
  contentType: String,
  data: Buffer,
}));

export const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: (process.env.VERCEL ? 4 : 8) * 1024 * 1024, files: 3 },
  fileFilter: (_, file, cb) => cb(null, ["image/jpeg", "image/png"].includes(file.mimetype)),
});

export async function storeImage(file) {
  const ext = file.mimetype === "image/png" ? "png" : "jpg";
  const name = `${randomUUID()}.${ext}`;
  await Image.create({ _id: name, contentType: file.mimetype, data: file.buffer });
  return name;
}

export async function serveImage(req, res) {
  try {
    const image = await Image.findById(req.params.filename);
    if (!image) return res.sendStatus(404);
    res.set("Cache-Control", "public, max-age=86400");
    res.type(image.contentType).send(image.data);
  } catch {
    res.sendStatus(500);
  }
}
