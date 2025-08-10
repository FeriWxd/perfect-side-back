const express = require("express");
const router = express.Router();
const Section = require("../models/Section");
const Topic = require("../models/Topic");

// Bölüm yarat
router.post("/", async (req, res) => {
  try {
    const { name, order } = req.body;
    if (!name?.trim()) return res.status(400).json({ message: "Ad lazımdır" });
    if (!Number.isInteger(order) || order < 1)
      return res.status(400).json({ message: "order düzgün deyil" });

    const doc = await Section.create({ name: name.trim(), order });
    res.json(doc);
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
});

// Bütün bölümlər
router.get("/", async (_req, res) => {
  const list = await Section.find({}).sort({ order: 1 });
  res.json(list);
});

// Bir bölümün konuları
router.get("/:id/topics", async (req, res) => {
  const { id } = req.params;
  const topics = await Topic.find({ sectionId: id }).sort({ order: 1 });
  res.json(topics);
});

module.exports = router;
