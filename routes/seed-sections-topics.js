// backend/seed-sections-topics.js
require("dotenv").config();
const mongoose = require("mongoose");

const Section = require("./models/Section");
const Topic   = require("./models/Topic");

async function run() {
  try {
    if (!process.env.MONGO_URI) {
      console.error("❌ MONGO_URI .env-də tapılmadı");
      process.exit(1);
    }

    await mongoose.connect(process.env.MONGO_URI);
    console.log("✅ MongoDB bağlantısı quruldu");

    await Section.deleteMany({});
    await Topic.deleteMany({});

    const s1 = await Section.create({ name: "Natural ədədlər", order: 1 });
    const s2 = await Section.create({ name: "Kesirlər",       order: 2 });

    await Topic.create({ name: "Toplama",       sectionId: s1._id, order: 1 });
    await Topic.create({ name: "Çıkarma",       sectionId: s1._id, order: 2 });
    await Topic.create({ name: "Kesir toplama", sectionId: s2._id, order: 1 });

    console.log("🎯 Bölümler və konular uğurla əlavə olundu");
  } catch (err) {
    console.error("❌ Xəta:", err.message);
  } finally {
    await mongoose.connection.close();
    process.exit(0);
  }
}

run();
