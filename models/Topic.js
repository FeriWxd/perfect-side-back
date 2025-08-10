const mongoose = require("mongoose");

const TopicSchema = new mongoose.Schema(
  {
    sectionId: { type: mongoose.Schema.Types.ObjectId, ref: "Section", required: true, index: true },
    name: { type: String, required: true, trim: true },
    order: { type: Number, required: true }
  },
  { timestamps: true }
);

TopicSchema.index({ sectionId: 1, order: 1 }, { unique: true });

module.exports = mongoose.model("Topic", TopicSchema);
