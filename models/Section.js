// models/Section.js
const mongoose = require("mongoose");

const SectionSchema = new mongoose.Schema(
  {
    name:  { type: String, required: true, trim: true },
    order: { type: Number, required: true } // <- index:true-ni sildik
  },
  { timestamps: true }
);

// Unikal index burda qalsın
SectionSchema.index({ order: 1 }, { unique: true });

module.exports = mongoose.model("Section", SectionSchema);
