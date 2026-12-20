require('dotenv').config();
const express = require('express');
const { createHash, timingSafeEqual } = require('node:crypto');
const cors = require('cors');
const bodyParser = require('body-parser');
const { createClient } = require('@supabase/supabase-js');

const app = express();
app.disable('x-powered-by');
const PORT = process.env.PORT || 5001;

app.use(cors({ origin: (process.env.FRONTEND_URL || 'http://localhost:3000,http://127.0.0.1:3000').split(',').map(value => value.trim()) }));

// FIXED
app.use(bodyParser.json({ limit: '256kb' }));
app.use(bodyParser.urlencoded({ limit: '256kb', extended: true }));

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ;
const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);


function requireAdmin(req, res, next) {
  const token = process.env.ADMIN_TOKEN || '';
  if (Buffer.byteLength(token) < 32) return res.status(503).json({error:'Admin access not configured'});
  const supplied = req.get('authorization') || '';
  const digest = value => createHash('sha256').update(value).digest();
  if (!timingSafeEqual(digest(supplied), digest('Bearer ' + token))) return res.status(401).json({error:'Unauthorized'});
  next();
}

// Fetch Shared Video Feed List
app.get('/api/videos', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('videos')
      .select('id,title,channel,length,price,desc_source,thumb,uploaded_at')
      .order('uploaded_at', { ascending: false });

    if (error) throw error;
    
    const synchronizedFeed = data.map(v => ({
      id: v.id,
      title: v.title,
      channel: v.channel,
      length: v.length,
      price: v.price,
      desc: Number(v.price) === 0 ? v.desc_source : null,
      thumb: v.thumb,
      uploadedAt: v.uploaded_at
    }));

    res.status(200).json(synchronizedFeed);
  } catch (err) {
    console.error("Database read extraction failure:", err.message);
    res.status(500).json({ error: "Cloud sync failure." });
  }
});

// Publish New Video Entry Universally
app.post('/api/videos', requireAdmin, async (req, res) => {
  const { id, title, channel, length, price, desc, thumb, uploadedAt } = req.body;
  if (typeof title !== "string" || !title.trim() || title.length > 200 || typeof channel !== "string" || !channel.trim() || channel.length > 120 || !Number.isFinite(Number(price ?? 0)) || Number(price ?? 0) < 0) return res.status(400).json({ error: "Missing metadata fields." });

  try {
    const { error } = await supabase
      .from('videos')
      .insert([{
        id: id,
        title: title,
        channel: channel,
        length: length,
        price: price || '0',
        desc_source: desc,
        thumb: thumb,
        uploaded_at: uploadedAt || new Date().toISOString()
      }]);

    if (error) throw error;
    console.log(`[REAL-TIME SYNC] Successfully committed: "${title}" straight to cloud servers.`);
    return res.status(201).json({ success: true });
  } catch (err) {
    console.error("Supabase insertion dropped payload reject:", err.message);
    return res.status(500).json({ error: "Data pipeline execution exception." });
  }
});

// FIXED DELETION
app.delete('/api/videos/:id', requireAdmin, async (req, res) => {
  const targetId = req.params.id;
  try {
    const { error } = await supabase
      .from('videos')
      .delete()
      .eq('id', targetId); // VIDEO ID TARGETING

    if (error) throw error;
    console.log(`[CLOUD DATA CLEAN] Purged video item ID [${targetId}] from databases.`);
    return res.status(200).json({ success: true });
  } catch (err) {
    console.error("Target deletion loop aborted:", err.message);
    return res.status(500).json({ error: "Purge process failure." });
  }
});

app.get('/api/verify-video', (req, res) => { res.status(200).json({ purchased: false }); });
app.post('/api/initialize-payment', (req, res) => { res.status(501).json({ success: false, error: "Payment gateway not configured" }); });
app.get('/api/check-payment-status', (req, res) => { res.status(200).json({ status: "unverified", paid: false }); });

app.listen(PORT, () => {
  console.log(`PlayHub Core Systems Active & Listening on Port ${PORT}`);
});
