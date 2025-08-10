const express = require("express");
const router = express.Router();
const multer = require("multer");
const { v4: uuidv4 } = require("uuid");
const streamifier = require("streamifier");
const mongoose = require("mongoose");

const cloudinary = require("../utils/cloudinary");
const Question = require("../models/Question");
const Block = require("../models/Block");

const storage = multer.memoryStorage();
const upload = multer({ storage });

const uploadStreamAsync = (buffer, options) =>
  new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(options, (err, result) => {
      if (err) return reject(err);
      resolve(result);
    });
    streamifier.createReadStream(buffer).pipe(stream);
  });

async function ensureBlockIdFromLegacy(topic, blockNumber) {
  let blk = await Block.findOne({ topic, number: blockNumber });
  if (blk) return blk._id;
  blk = await Block.create({ topic, number: blockNumber, position: 0 });
  return blk._id;
}

function convertDifficulty(val) {
  const map = { kolay: "easy", orta: "medium", çətin: "hard", zor: "hard", hard: "hard", medium: "medium", easy: "easy" };
  return map[val] || "easy";
}
function convertCategory(val) {
  const map = { sayisal: "math", riyaziyyat: "math", geometri: "geometry", math: "math", geometry: "geometry" };
  return map[val] || "math";
}

router.post(
  "/upload",
  upload.any(),
  async (req, res) => {
    try {
      const { questionType, difficulty, category, topic, group, blockNumber, correctAnswer, numericAnswer, blockId } = req.body;

      if (!["test", "open"].includes(questionType)) return res.status(400).json({ message: "Yanlış sual tipi!" });

      let usedBlockId = null;
      if (blockId) {
        if (!mongoose.Types.ObjectId.isValid(blockId)) return res.status(400).json({ message: "Yanlış blockId" });
        usedBlockId = blockId;
      } else {
        if (!topic || topic.trim() === "") return res.status(400).json({ message: "Mövzu (topic) boş ola bilməz." });
        const parsed = parseInt(blockNumber);
        if (isNaN(parsed)) return res.status(400).json({ message: "Blok nömrəsi düzgün deyil." });
        usedBlockId = await ensureBlockIdFromLegacy(topic.trim(), parsed);
      }

      // eyni block + type?
      const existing = await Question.findOne({
        blockId: usedBlockId,
        type: group === "örnek" ? "example" : "homework",
      });
      if (existing) return res.status(400).json({ message: `Bu blok üçün artıq '${group}' tipində sual mövcuddur.` });

      const qFile = req.files.find((f) => f.fieldname === "questionImage");
      if (!qFile) return res.status(400).json({ message: "Sual şəkli yoxdur!" });

      const uploadedQuestion = await uploadStreamAsync(qFile.buffer, {
        folder: "questions",
        public_id: `q-${uuidv4()}`,
      });

      let answerUrls = {};
      if (questionType === "test") {
        for (const key of ["A", "B", "C", "D", "E"]) {
          const file = req.files.find((f) => f.fieldname === `answerImage_${key}`);
          if (!file) return res.status(400).json({ message: `Variant ${key} şəkli yoxdur!` });
          const up = await uploadStreamAsync(file.buffer, { folder: "answers", public_id: `a-${uuidv4()}-${key}` });
          answerUrls[key] = up.secure_url;
        }
      }

      const legacyTopic = topic?.trim();
      const legacyBlock = parseInt(blockNumber);

      const doc = await Question.create({
        blockId: usedBlockId,
        topic: legacyTopic || "legacy",
        blockNumber: isNaN(legacyBlock) ? 0 : legacyBlock,
        imageUrl: uploadedQuestion.secure_url,
        answerImageUrl: questionType === "test" ? answerUrls[correctAnswer] : numericAnswer,
        type: group === "örnek" ? "example" : "homework",
        difficulty: convertDifficulty(difficulty),
        category: convertCategory(category),
        ...(questionType === "test" && {
          answerImage_A: answerUrls.A,
          answerImage_B: answerUrls.B,
          answerImage_C: answerUrls.C,
          answerImage_D: answerUrls.D,
          answerImage_E: answerUrls.E,
        }),
      });

      res.json({ message: "✅ Sual əlavə edildi", id: doc._id });
    } catch (err) {
      if (err?.code === 11000) return res.status(400).json({ message: "Bu blokda bu tipdən artıq sual var" });
      console.error("❌ Upload error:", err);
      res.status(500).json({ message: "Server xətası", error: err.message });
    }
  }
);

// List
router.get("/", async (req, res) => {
  try {
    const questions = await Question.find().sort({ createdAt: -1 });
    res.json(questions);
  } catch (err) {
    console.error("❌ Sualları çəkmək mümkün olmadı:", err);
    res.status(500).json({ message: "Server xətası" });
  }
});

// Delete topic
router.delete("/delete-topic/:topic", async (req, res) => {
  try {
    const { topic } = req.params;
    await Question.deleteMany({ topic });
    res.json({ message: `Mövzu '${topic}' və bütün sualları silindi` });
  } catch (err) {
    console.error("❌ Mövzu silinərkən xəta:", err);
    res.status(500).json({ error: "Mövzu silinərkən xəta baş verdi" });
  }
});

// Delete block (legacy)
router.delete("/delete-block/:topic/:blockNumber", async (req, res) => {
  try {
    const { topic, blockNumber } = req.params;
    await Question.deleteMany({ topic, blockNumber: parseInt(blockNumber) });
    res.json({ message: `Mövzu '${topic}' içindəki Blok ${blockNumber} silindi` });
  } catch (err) {
    console.error("❌ Blok silinərkən xəta:", err);
    res.status(500).json({ error: "Blok silinərkən xəta baş verdi" });
  }
});

// Delete by id
router.delete("/:id", async (req, res) => {
  try {
    await Question.findByIdAndDelete(req.params.id);
    res.json({ message: "Sual silindi" });
  } catch (err) {
    console.error("❌ Sual silinərkən xəta:", err);
    res.status(500).json({ error: "Sual silinərkən xəta baş verdi" });
  }
});

module.exports = router;
