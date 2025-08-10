const mongoose = require("mongoose");
const { Schema } = mongoose;

const StatusSchema = new Schema(
  {
    studentId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    date: { type: String, required: true }, // YYYY-MM-DD (Baku 04:00 esaslı)
    defteriDuzensiz: { type: Boolean, default: false },
    dersiDeftereYazmadi: { type: Boolean, default: false },
    gecikti: { type: Boolean, default: false },
    derseGelmedi: { type: Boolean, default: false },
    basarili: { type: Boolean, default: false },
  },
  { timestamps: true }
);

// Aynı öğrenci + aynı gün sadece 1 kayıt
StatusSchema.index({ studentId: 1, date: 1 }, { unique: true });

module.exports = mongoose.model("Status", StatusSchema);
