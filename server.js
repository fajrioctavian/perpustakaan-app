const express = require("express");
const { Pool } = require("pg");
const path = require("path");

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_URL ? { rejectUnauthorized: false } : false,
});

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

// Daftar semua buku + status pinjam
app.get("/api/buku", async (req, res) => {
  try {
    const { rows } = await pool.query(
      "SELECT id, judul AS title, penulis AS author, kategori AS cat, due FROM v_buku ORDER BY id"
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Tambah buku
app.post("/api/buku", async (req, res) => {
  try {
    const { judul, penulis, kategori } = req.body || {};
    const katRes = await pool.query("SELECT id FROM kategori WHERE nama = $1", [kategori]);
    const k = katRes.rows[0];
    if (!judul || !penulis || !k) {
      return res.status(400).json({ error: "Data tidak valid" });
    }
    const ins = await pool.query(
      "INSERT INTO buku (judul, penulis, kategori_id) VALUES ($1, $2, $3) RETURNING id",
      [judul.trim(), penulis.trim(), k.id]
    );
    res.status(201).json({ id: ins.rows[0].id });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Hapus buku
app.delete("/api/buku/:id", async (req, res) => {
  try {
    await pool.query("DELETE FROM buku WHERE id = $1", [req.params.id]);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Pinjam (7 hari)
app.post("/api/buku/:id/pinjam", async (req, res) => {
  try {
    await pool.query("INSERT INTO peminjaman (buku_id) VALUES ($1)", [req.params.id]);
    res.json({ ok: true });
  } catch (e) {
    if (e.code === "23505") {
      return res.status(409).json({ error: "Buku sedang dipinjam" });
    }
    res.status(500).json({ error: e.message });
  }
});

// Kembalikan
app.post("/api/buku/:id/kembali", async (req, res) => {
  try {
    await pool.query(
      "UPDATE peminjaman SET tanggal_kembali = CURRENT_DATE WHERE buku_id = $1 AND tanggal_kembali IS NULL",
      [req.params.id]
    );
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = app;

if (require.main === module) {
  const PORT = process.env.PORT || 3000;
  app.listen(PORT, () => console.log(`Server jalan di port ${PORT}`));
}