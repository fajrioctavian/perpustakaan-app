const express = require("express");
const Database = require("better-sqlite3");
const fs = require("fs");
const path = require("path");

const DB_FILE = path.join(__dirname, "perpustakaan.db");
const baru = !fs.existsSync(DB_FILE);
const db = new Database(DB_FILE);
db.pragma("foreign_keys = ON");
if (baru) db.exec(fs.readFileSync(path.join(__dirname, "perpustakaan.sql"), "utf8"));

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

// Daftar semua buku + status pinjam
app.get("/api/buku", (req, res) => {
  res.json(db.prepare("SELECT id, judul AS title, penulis AS author, kategori AS cat, due FROM v_buku ORDER BY id").all());
});

// Tambah buku
app.post("/api/buku", (req, res) => {
  const { judul, penulis, kategori } = req.body || {};
  const k = db.prepare("SELECT id FROM kategori WHERE nama = ?").get(kategori);
  if (!judul || !penulis || !k) return res.status(400).json({ error: "Data tidak valid" });
  const r = db.prepare("INSERT INTO buku (judul, penulis, kategori_id) VALUES (?, ?, ?)").run(judul.trim(), penulis.trim(), k.id);
  res.status(201).json({ id: Number(r.lastInsertRowid) });
});

// Hapus buku
app.delete("/api/buku/:id", (req, res) => {
  db.prepare("DELETE FROM buku WHERE id = ?").run(req.params.id);
  res.json({ ok: true });
});

// Pinjam (7 hari)
app.post("/api/buku/:id/pinjam", (req, res) => {
  try {
    db.prepare("INSERT INTO peminjaman (buku_id) VALUES (?)").run(req.params.id);
    res.json({ ok: true });
  } catch (e) {
    res.status(409).json({ error: "Buku sedang dipinjam" });
  }
});

// Kembalikan
app.post("/api/buku/:id/kembali", (req, res) => {
  db.prepare("UPDATE peminjaman SET tanggal_kembali = date('now') WHERE buku_id = ? AND tanggal_kembali IS NULL").run(req.params.id);
  res.json({ ok: true });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server jalan di port ${PORT}`));