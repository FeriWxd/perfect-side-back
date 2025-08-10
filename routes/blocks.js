// backend/routes/blocks.js
const express = require("express");
const router = express.Router();
const mongoose = require("mongoose");
const Block = require("../models/Block");
const Question = require("../models/Question");

// Legacy: string topic + number ilə blok yarat (köhnə UI üçün saxlanıb)
router.post("/create", async (req, res) => {
  try {
    const { number, topic } = req.body;
    if (!Number.isInteger(number) || number < 1)
      return res.status(400).json({ message: "number düzgün deyil" });
    if (!topic?.trim())
      return res.status(400).json({ message: "topic lazımdır" });

    const newBlock = new Block({ number, topic, position: 0 });
    await newBlock.save();
    res.json({ message: "✅ Blok əlavə edildi", block: newBlock });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Blok yaratmaqda xəta" });
  }
});

// Yeni: topicId + (opsional) blockNumber və/ya title ilə blok yarat
router.post("/create-by-topic", async (req, res) => {
  try {
    const { topicId, blockNumber, title } = req.body;
    if (!topicId || !mongoose.Types.ObjectId.isValid(topicId))
      return res.status(400).json({ message: "Yanlış topicId" });

    // blockNumber varsa doğrula və uniqueness yoxla
    if (blockNumber !== undefined && (!Number.isInteger(blockNumber) || blockNumber < 1)) {
      return res.status(400).json({ message: "blockNumber düzgün deyil" });
    }
    if (Number.isInteger(blockNumber)) {
      const exists = await Block.findOne({ topicId, blockNumber });
      if (exists) return res.status(409).json({ message: "Bu konunun bu blok nömrəsi artıq var" });
    }

    const payload = { topicId, position: 0 };
    if (Number.isInteger(blockNumber)) {
      payload.blockNumber = blockNumber;
      payload.number = blockNumber; // legacy uyumluluq
    }
    if (title?.trim()) payload.title = title.trim();

    const doc = await Block.create(payload);
    res.json(doc);
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
});

// Legacy: sürüklə-burax sıralama yadda saxla
router.put("/reorder", async (req, res) => {
  try {
    const { blocks } = req.body; // [{ _id, position }]
    if (!Array.isArray(blocks) || blocks.length === 0)
      return res.status(400).json({ message: "blocks boş ola bilməz" });

    const bulkOps = blocks.map((b) => ({
      updateOne: { filter: { _id: b._id }, update: { position: b.position } }
    }));

    await Block.bulkWrite(bulkOps);
    res.json({ message: "✅ Sıralama yadda saxlanıldı" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "❌ Sıralama xətası" });
  }
});

// Bütün bloklar (debug/istifadə)
router.get("/", async (_req, res) => {
  try {
    const blocks = await Block.find();
    res.json(blocks);
  } catch {
    res.status(500).json({ message: "Bloklar tapılmadı" });
  }
});

// Xülasə: bu blokda örnek/ev ödevi varmı? (frontend group sahəsinə baxır)
router.get("/:id/summary", async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id))
    return res.status(400).json({ message: "Yanlış blok id" });

  // Yeni şema: group = "örnek" | "ev ödevi"
  // (Eski şema üçün type === "example"/"homework" da yoxlayırıq)
  const list = await Question.find({ blockId: id }).select("group type").lean();
  const hasOrnek = list.some((x) => x.group === "örnek" || x.type === "example");
  const hasOdev  = list.some((x) => x.group === "ev ödevi" || x.type === "homework");
  res.json({ hasOrnek, hasOdev, total: list.length });
});

// Bloku sil (istəyə bağlı: blokdakı sualları da silə bilərsən)
router.delete("/:id", async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id))
    return res.status(400).json({ message: "Yanlış blockId" });

  await Block.findByIdAndDelete(id);
  // Əgər istəsən:
  // await Question.deleteMany({ blockId: id });

  res.json({ message: "Blok silindi" });
});

module.exports = router;
