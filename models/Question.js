const mongoose = require("mongoose");

const questionSchema = new mongoose.Schema(
  {
    // Yeni
    blockId: { type: mongoose.Schema.Types.ObjectId, ref: "Block", index: true },

    // Legacy (compat)
    topic: { type: String, required: true },
    blockNumber: { type: Number, required: true },

    imageUrl: { type: String, required: true },
    answerImageUrl: { type: String },
    answerImage_A: { type: String },
    answerImage_B: { type: String },
    answerImage_C: { type: String },
    answerImage_D: { type: String },
    answerImage_E: { type: String },

    type: { type: String, enum: ["example", "homework"], required: true },
    difficulty: { type: String, enum: ["easy", "medium", "hard"], required: true },
    category: { type: String, enum: ["math", "geometry"], required: true }
  },
  { timestamps: true }
);

questionSchema.index({ blockId: 1, type: 1 }, { unique: true, sparse: true });

module.exports = mongoose.model("Question", questionSchema);
