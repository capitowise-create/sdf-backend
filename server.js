// ===== Savour 'D' Flavour — Order Server =====
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { MongoClient } = require('mongodb');

const app = express();
app.use(cors());
app.use(express.json());

// ⚠️ Replace <db_password> below with your real database password
const MONGO_URI = process.env.MONGO_URI;

const client = new MongoClient(MONGO_URI);
let ordersCollection;

async function connectDB() {
  try {
    await client.connect();
    const db = client.db('savourdflavour');
    ordersCollection = db.collection('orders');
    console.log('✅ Connected to MongoDB');
  } catch (err) {
    console.error('❌ Database connection failed:', err.message);
  }
}
connectDB();

// Test route — visit http://localhost:3000 in browser
app.get('/', (req, res) => {
  res.send('Savour D Flavour server is running! 🔥');
});

// Customer places an order
app.post('/api/orders', async (req, res) => {
  try {
    const order = req.body;
    order.createdAt = new Date();
    order.adminStatus = 'preparing';   // every new order starts as preparing
    const result = await ordersCollection.insertOne(order);
    console.log('📥 New order received:', order.orderId);
    res.json({ success: true, id: result.insertedId });
  } catch (err) {
    console.error('Error saving order:', err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

// Admin fetches all orders
app.get('/api/orders', async (req, res) => {
  try {
    const orders = await ordersCollection.find({}).sort({ createdAt: -1 }).toArray();
    res.json({ success: true, orders });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Admin updates an order (ready / picked / payment verified)
app.patch('/api/orders/:orderId', async (req, res) => {
  try {
    const { orderId } = req.params;
    await ordersCollection.updateOne({ orderId }, { $set: req.body });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ===== SOLD-OUT ITEMS =====
const soldOutCollection = () => client.db('savourdflavour').collection('soldout');

// Get today's sold-out item IDs
app.get('/api/soldout/:dateKey', async (req, res) => {
  try {
    const doc = await soldOutCollection().findOne({ dateKey: req.params.dateKey });
    res.json({ success: true, ids: doc ? doc.ids : [] });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Save today's sold-out item IDs
app.post('/api/soldout/:dateKey', async (req, res) => {
  try {
    const { ids } = req.body;
    await soldOutCollection().updateOne(
      { dateKey: req.params.dateKey },
      { $set: { dateKey: req.params.dateKey, ids } },
      { upsert: true }
    );
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Start the server
const PORT = 3000;
app.listen(PORT, () => {
  console.log(`🚀 Server running at http://localhost:${PORT}`);
});