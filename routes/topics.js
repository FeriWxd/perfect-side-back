// backend/routes/topics.js
const express = require("express");
const router = express.Router();
const mongoose = require("mongoose");

const Topic = require("../models/Topic");
const Block = require("../models/Block");
// Eğer blokla ilişkili soruları da sileceksen aç:
// const Question = require("../models/Question");

// TÜM KONULARI GETİR (sections ile gruplamak için sectionId dahil)
router.get("/", async (_req, res) => {
  try {
    const items = await Topic.find({})
      .sort({ sectionId: 1, order: 1, name: 1 })
      .lean();
    res.json(items);
  } catch (e) {
    res.status(500).json({ message: "Konular getirilemedi" });
  }
});

// Konu yarat (senin paylaştığından)
router.post("/", async (req, res) => {
  try {
    const { sectionId, name, order } = req.body;
    if (!sectionId || !mongoose.Types.ObjectId.isValid(sectionId))
      return res.status(400).json({ message: "Yanlış sectionId" });
    if (!name?.trim()) return res.status(400).json({ message: "Ad lazımdır" });
    if (!Number.isInteger(order) || order < 1)
      return res.status(400).json({ message: "order düzgün deyil" });

    const doc = await Topic.create({ sectionId, name: name.trim(), order });
    res.json(doc);
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
});

// Bir konunun blokları (senin paylaştığından)
router.get("/:id/blocks", async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id))
    return res.status(400).json({ message: "Yanlış topicId" });

  const blocks = await Block.find({ topicId: id }).sort({ blockNumber: 1 });
  res.json(blocks);
});

// Konu sil (sol listeden silince)
router.delete("/:id", async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id))
    return res.status(400).json({ message: "Yanlış topicId" });

  await Topic.findByIdAndDelete(id);
  // İsteğe bağlı temizlik:
  // await Block.deleteMany({ topicId: id });
  // await Question.deleteMany({ topicId: id });
  res.json({ message: "Konu silindi" });
});

module.exports = router;
