import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import dotenv from "dotenv";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const JWT_SECRET = process.env.JWT_SECRET || "invoicepro_secret_key_2026";

mongoose
  .connect(process.env.MONGODB_URI)
  .then(() => console.log("MongoDB Connected"))
  .catch((err) => console.error("MongoDB Error:", err));

// --- MODELS ---
const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    businessName: { type: String, default: "My Freelance Studio" },
    gstin: { type: String, default: "" },
    address: { type: String, default: "" },
    upiId: { type: String, default: "" },
  },
  { timestamps: true }
);
const User = mongoose.model("User", userSchema);

const clientSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    name: { type: String, required: true },
    email: { type: String, required: true },
    phone: { type: String, default: "" },
    gstin: { type: String, default: "" },
    address: { type: String, default: "" },
  },
  { timestamps: true }
);
const Client = mongoose.model("Client", clientSchema);

const invoiceSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    invoiceNumber: { type: String, required: true },
    clientName: { type: String, required: true },
    clientEmail: { type: String, required: true },
    clientGstin: { type: String, default: "" },
    items: [
      {
        description: String,
        quantity: Number,
        rate: Number,
      },
    ],
    gstRate: { type: Number, default: 18 },
    subtotal: Number,
    gstAmount: Number,
    total: Number,
    dueDate: { type: String, required: true },
    status: { type: String, enum: ["Paid", "Unpaid"], default: "Unpaid" },
  },
  { timestamps: true }
);
const Invoice = mongoose.model("Invoice", invoiceSchema);

// --- AUTH MIDDLEWARE ---
const auth = (req, res, next) => {
  const token = req.headers.authorization?.split(" ")[1];
  if (!token) return res.status(401).json({ error: "Unauthorized" });
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.userId = decoded.id;
    next();
  } catch {
    res.status(401).json({ error: "Invalid token" });
  }
};

// --- AUTH ROUTES ---
app.post("/api/auth/register", async (req, res) => {
  try {
    const { name, email, password, businessName } = req.body;
    const exists = await User.findOne({ email });
    if (exists) return res.status(400).json({ error: "Email already registered" });

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await User.create({
      name,
      email,
      password: hashedPassword,
      businessName: businessName || `${name}'s Studio`,
    });

    const token = jwt.sign({ id: user._id }, JWT_SECRET, { expiresIn: "7d" });
    res.json({
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        businessName: user.businessName,
        gstin: user.gstin,
        address: user.address,
        upiId: user.upiId,
      },
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (!user) return res.status(400).json({ error: "Invalid email or password" });

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) return res.status(400).json({ error: "Invalid email or password" });

    const token = jwt.sign({ id: user._id }, JWT_SECRET, { expiresIn: "7d" });
    res.json({
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        businessName: user.businessName,
        gstin: user.gstin,
        address: user.address,
        upiId: user.upiId,
      },
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get("/api/auth/profile", auth, async (req, res) => {
  const user = await User.findById(req.userId).select("-password");
  res.json(user);
});

app.put("/api/auth/profile", auth, async (req, res) => {
  const { name, businessName, gstin, address, upiId } = req.body;
  const user = await User.findByIdAndUpdate(
    req.userId,
    { name, businessName, gstin, address, upiId },
    { new: true }
  ).select("-password");
  res.json(user);
});

// --- CLIENTS ROUTES ---
app.get("/api/clients", auth, async (req, res) => {
  const clients = await Client.find({ userId: req.userId }).sort({ createdAt: -1 });
  res.json(clients);
});

app.post("/api/clients", auth, async (req, res) => {
  try {
    const client = await Client.create({ ...req.body, userId: req.userId });
    res.status(201).json(client);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.delete("/api/clients/:id", auth, async (req, res) => {
  await Client.findOneAndDelete({ _id: req.params.id, userId: req.userId });
  res.json({ message: "Client deleted" });
});

// --- INVOICES ROUTES ---
app.get("/api/invoices", auth, async (req, res) => {
  const invoices = await Invoice.find({ userId: req.userId }).sort({ createdAt: -1 });
  res.json(invoices);
});

app.post("/api/invoices", auth, async (req, res) => {
  try {
    const { clientName, clientEmail, clientGstin, items, gstRate, dueDate } = req.body;
    const subtotal = items.reduce((sum, i) => sum + Number(i.quantity) * Number(i.rate), 0);
    const gstAmount = (subtotal * Number(gstRate)) / 100;
    const total = subtotal + gstAmount;
    const count = await Invoice.countDocuments({ userId: req.userId });
    const invoiceNumber = `INV-${new Date().getFullYear()}-${String(count + 101).padStart(3, "0")}`;

    const invoice = await Invoice.create({
      userId: req.userId,
      invoiceNumber,
      clientName,
      clientEmail,
      clientGstin: clientGstin || "",
      items,
      gstRate: Number(gstRate),
      subtotal,
      gstAmount,
      total,
      dueDate,
    });
    res.status(201).json(invoice);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.patch("/api/invoices/:id/status", auth, async (req, res) => {
  const invoice = await Invoice.findOne({ _id: req.params.id, userId: req.userId });
  if (!invoice) return res.status(404).json({ error: "Not found" });
  invoice.status = invoice.status === "Paid" ? "Unpaid" : "Paid";
  await invoice.save();
  res.json(invoice);
});

app.delete("/api/invoices/:id", auth, async (req, res) => {
  await Invoice.findOneAndDelete({ _id: req.params.id, userId: req.userId });
  res.json({ message: "Invoice deleted" });
});

// --- ANALYTICS ROUTE ---
app.get("/api/analytics", auth, async (req, res) => {
  const invoices = await Invoice.find({ userId: req.userId });
  const today = new Date().toISOString().split("T")[0];

  let totalBilled = 0, collected = 0, pending = 0, overdue = 0;
  let paidCount = 0, unpaidCount = 0, overdueCount = 0;
  const monthlyMap = {};

  invoices.forEach((inv) => {
    totalBilled += inv.total;
    if (inv.status === "Paid") {
      collected += inv.total;
      paidCount++;
    } else if (inv.dueDate < today) {
      overdue += inv.total;
      overdueCount++;
    } else {
      pending += inv.total;
      unpaidCount++;
    }

    const month = new Date(inv.createdAt).toLocaleString("en-IN", { month: "short" });
    monthlyMap[month] = (monthlyMap[month] || 0) + inv.total;
  });

  const monthlyRevenue = Object.entries(monthlyMap).map(([month, amount]) => ({
    month,
    amount: Math.round(amount),
  }));

  res.json({
    totalBilled,
    collected,
    pending,
    overdue,
    statusBreakdown: [
      { name: "Paid", value: paidCount },
      { name: "Pending", value: unpaidCount },
      { name: "Overdue", value: overdueCount },
    ],
    monthlyRevenue,
  });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));