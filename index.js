const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
require("dotenv").config();

const User = require("./models/User");
const questionRoutes = require("./routes/questions");
const blockRoutes = require("./routes/blocks");
const statusRoutes = require("./routes/status");
const sectionsRoutes = require("./routes/sections");
const topicsRoutes = require("./routes/topics");

const app = express();

// Middlewares
app.use(cors());
app.use(express.json());

// Auth middlewares
const authenticate = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) return res.status(401).json({ message: "Token təqdim edilməyib" });
  const token = authHeader.split(" ")[1];
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    res.status(403).json({ message: "Token etibarsız və ya vaxtı keçib" });
  }
};

const isAdmin = (req, res, next) => {
  if (req.user.role !== "admin") return res.status(403).json({ message: "Yalnız admin icazəlidir" });
  next();
};

// DB connect & start
async function createAdmin() {
  const exists = await User.findOne({ username: "admin" });
  if (exists) return console.log("ℹ️ Admin artıq mövcuddur");
  const hashed = await bcrypt.hash("admin123", 10);
  const admin = new User({
    firstName: "Admin",
    lastName: "User",
    username: "admin",
    password: hashed,
    group: "-",
    role: "admin",
  });
  await admin.save();
  console.log("✅ Admin yaradıldı: admin / admin123");
}

mongoose
  .connect(process.env.MONGO_URI)
  .then(async () => {
    console.log("✅ MongoDB bağlantısı uğurla quruldu");
    await createAdmin();
    app.listen(5000, "0.0.0.0", () => {
      console.log("🚀 Backend çalışır: http://localhost:5000");
    });
  })
  .catch((err) => {
    console.error("❌ MongoDB bağlantı xətası:", err.message);
  });

// Auth routes
app.post("/api/register", async (req, res) => {
  const { firstName, lastName, username, password, group } = req.body;
  try {
    const exists = await User.findOne({ username });
    if (exists) return res.status(400).json({ message: "Bu istifadəçi adı artıq mövcuddur" });
    const hashed = await bcrypt.hash(password, 10);
    const newUser = new User({ firstName, lastName, username, password: hashed, group, role: "user" });
    await newUser.save();
    res.json({ message: "Qeydiyyat uğurla tamamlandı" });
  } catch {
    res.status(500).json({ message: "Server xətası" });
  }
});

app.post("/api/admin-register", async (req, res) => {
  const { firstName, lastName, username, password } = req.body;
  try {
    const exists = await User.findOne({ username });
    if (exists) return res.status(400).json({ message: "Bu istifadəçi adı mövcuddur" });
    const hashed = await bcrypt.hash(password, 10);
    const newAdmin = new User({ firstName, lastName, username, password: hashed, group: "-", role: "admin" });
    await newAdmin.save();
    res.json({ message: "Admin qeydiyyatı uğurla tamamlandı" });
  } catch {
    res.status(500).json({ message: "Xəta baş verdi" });
  }
});

app.post("/api/login", async (req, res) => {
  const { username, password } = req.body;
  try {
    const user = await User.findOne({ username });
    if (!user) return res.status(400).json({ message: "İstifadəçi tapılmadı" });
    const valid = await bcrypt.compare(password, user.password);
    if (!valid) return res.status(401).json({ message: "Şifrə yanlışdır" });
    const token = jwt.sign(
      { username: user.username, firstName: user.firstName, lastName: user.lastName, group: user.group, role: user.role, id: user._id },
      process.env.JWT_SECRET,
      { expiresIn: "1h" }
    );
    res.json({ token });
  } catch {
    res.status(500).json({ message: "Server xətası" });
  }
});

app.get("/api/profile", authenticate, (req, res) => res.json({ user: req.user }));
app.get("/api/users", authenticate, isAdmin, async (req, res) => {
  try {
    const users = await User.find({ role: { $ne: "admin" } }).select("-password");
    res.json(users);
  } catch {
    res.status(500).json({ message: "Server xətası" });
  }
});
app.delete("/api/users/:id", authenticate, isAdmin, async (req, res) => {
  try {
    const deleted = await User.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: "İstifadəçi tapılmadı" });
    res.json({ message: "İstifadəçi silindi" });
  } catch {
    res.status(500).json({ message: "Server xətası" });
  }
});
app.put("/api/users/:id", authenticate, isAdmin, async (req, res) => {
  try {
    const { group } = req.body;
    const updated = await User.findByIdAndUpdate(req.params.id, { group }, { new: true });
    if (!updated) return res.status(404).json({ message: "İstifadəçi tapılmadı" });
    res.json({ message: "Qrup yeniləndi", user: updated });
  } catch {
    res.status(500).json({ message: "Xəta baş verdi" });
  }
});

// Feature routes
app.use("/api/sections", sectionsRoutes);
app.use("/api/topics", topicsRoutes);
app.use("/api/blocks", blockRoutes);
app.use("/api/questions", questionRoutes);
app.use("/api/status", statusRoutes);
