// backend/routes/status.js
const express = require("express");
const router = express.Router();
const mongoose = require("mongoose");
const Status = require("../models/Status");

/**
 * Baku (UTC+4) için gün anahtarı.
 * Gün 04:00'de değişsin: 00:00–03:59 arası hala "dün" sayılır.
 * Bunu doğru hesaplamak için UTC zamanı +4 saat kaydırıp,
 * saat < 4 ise 1 gün geri alıyoruz ve UTC bileşenlerinden YYYY-MM-DD üretiyoruz.
 */
function todayKeyBaku4() {
  let d = new Date(Date.now() + 4 * 60 * 60 * 1000); // Baku lokal saate kaydır
  const hour = d.getUTCHours();                      // kaydırılmış saati UTC üzerinden okuyoruz (aslında Baku local)
  if (hour < 4) d = new Date(d.getTime() - 24 * 60 * 60 * 1000); // 04:00'dan önceyse bir gün geri
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/**
 * Status kaydet/güncelle (upsert).
 * Aynı (studentId + date) tekil; varsa günceller, yoksa oluşturur.
 * date gelmezse sunucuda Baku-04:00 sınırına göre hesaplanır.
 */
router.post("/", async (req, res) => {
  try {
    const {
      studentId,
      date, // opsiyonel
      defteriDuzensiz = false,
      dersiDeftereYazmadi = false,
      gecikti = false,
      derseGelmedi = false,
      basarili = false,
    } = req.body;

    if (!studentId || !mongoose.Types.ObjectId.isValid(studentId)) {
      return res.status(400).json({ message: "Yanlış veya eksik studentId" });
    }

    const dayKey = (typeof date === "string" && date.length === 10) ? date : todayKeyBaku4();

    const updated = await Status.findOneAndUpdate(
      { studentId, date: dayKey },
      {
        $set: {
          defteriDuzensiz: !!defteriDuzensiz,
          dersiDeftereYazmadi: !!dersiDeftereYazmadi,
          gecikti: !!gecikti,
          derseGelmedi: !!derseGelmedi,
          basarili: !!basarili,
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    res.json({ message: "✅ Kaydedildi", status: updated });
  } catch (err) {
    if (err && err.code === 11000) {
      return res.status(409).json({ message: "Bu gün için kayıt zaten var (unique)" });
    }
    console.error("Status upsert hatası:", err);
    res.status(500).json({ message: "Xəta baş verdi" });
  }
});

/**
 * Bir öğrencinin tüm geçmişi (en yeni en üstte)
 */
router.get("/:studentId", async (req, res) => {
  const { studentId } = req.params;
  if (!mongoose.Types.ObjectId.isValid(studentId)) {
    return res.status(400).json({ message: "Yanlış student ID formatı" });
  }
  try {
    const statuses = await Status.find({ studentId }).sort({ date: -1 }).lean();
    res.json(statuses);
  } catch (error) {
    res.status(500).json({ message: "Status tapılmadı", error });
  }
});

/**
 * Bugünkü status (Baku-04:00 sınırına göre)
 */
router.get("/today/:studentId", async (req, res) => {
  const { studentId } = req.params;
  if (!mongoose.Types.ObjectId.isValid(studentId)) {
    return res.status(400).json({ message: "Yanlış student ID formatı" });
  }
  const today = todayKeyBaku4();
  try {
    const status = await Status.findOne({ studentId, date: today }).lean();
    if (!status) return res.status(404).json({ message: "Bugünkü status tapılmadı" });
    res.json(status);
  } catch (error) {
    res.status(500).json({ message: "Bugünkü status alınmadı", error });
  }
});

module.exports = router;
