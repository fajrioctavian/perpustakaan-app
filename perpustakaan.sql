-- Database Perpustakaan (SQLite)
PRAGMA foreign_keys = ON;

-- Tabel kategori
CREATE TABLE kategori (
    id    INTEGER PRIMARY KEY AUTOINCREMENT,
    nama  TEXT NOT NULL UNIQUE,
    warna TEXT NOT NULL DEFAULT '#8A6D2F'   -- warna punggung buku di rak
);

-- Tabel buku
CREATE TABLE buku (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    judul       TEXT NOT NULL CHECK (length(trim(judul)) > 0),
    penulis     TEXT NOT NULL CHECK (length(trim(penulis)) > 0),
    kategori_id INTEGER NOT NULL REFERENCES kategori(id) ON UPDATE CASCADE ON DELETE RESTRICT,
    dibuat_pada TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_buku_kategori ON buku(kategori_id);
CREATE INDEX idx_buku_judul    ON buku(judul);

-- Tabel peminjaman (riwayat lengkap)
-- tanggal_kembali NULL = buku masih dipinjam
CREATE TABLE peminjaman (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    buku_id         INTEGER NOT NULL REFERENCES buku(id) ON DELETE CASCADE,
    tanggal_pinjam  TEXT NOT NULL DEFAULT (date('now')),
    jatuh_tempo     TEXT NOT NULL DEFAULT (date('now', '+7 day')),
    tanggal_kembali TEXT,
    CHECK (jatuh_tempo >= tanggal_pinjam)
);
-- Satu buku hanya boleh punya satu pinjaman aktif
CREATE UNIQUE INDEX uq_pinjaman_aktif ON peminjaman(buku_id) WHERE tanggal_kembali IS NULL;

-- View: status buku (setara field "due" di aplikasi)
CREATE VIEW v_buku AS
SELECT b.id, b.judul, b.penulis, k.nama AS kategori, k.warna,
       p.jatuh_tempo AS due,
       CASE WHEN p.id IS NULL THEN 'Tersedia' ELSE 'Dipinjam' END AS status
FROM buku b
JOIN kategori k ON k.id = b.kategori_id
LEFT JOIN peminjaman p ON p.buku_id = b.id AND p.tanggal_kembali IS NULL;

-- Data awal
INSERT INTO kategori (nama, warna) VALUES
 ('Pengembangan Diri', '#2F4B7C'),
 ('Novel',             '#7A4B8F'),
 ('Sejarah',           '#2F7A5B'),
 ('Lainnya',           '#8A6D2F');

INSERT INTO buku (judul, penulis, kategori_id) VALUES
 ('Laskar Pelangi', 'Andrea Hirata', 2),
 ('Bumi Manusia', 'Pramoedya Ananta Toer', 2),
 ('Negeri 5 Menara', 'A. Fuadi', 2),
 ('Laut Bercerita', 'Leila S. Chudori', 2),
 ('Cantik Itu Luka', 'Eka Kurniawan', 2),
 ('Pulang', 'Tere Liye', 2),
 ('Ronggeng Dukuh Paruk', 'Ahmad Tohari', 2),
 ('Supernova: Ksatria, Puteri, dan Bintang Jatuh', 'Dee Lestari', 2),
 ('Filosofi Teras', 'Henry Manampiring', 1),
 ('Atomic Habits', 'James Clear', 1),
 ('Sapiens', 'Yuval Noah Harari', 3),
 ('Sejarah Indonesia Modern', 'M.C. Ricklefs', 3);

-- ===== Query yang setara dengan fitur aplikasi =====
-- Cari judul/penulis + filter kategori:
--   SELECT * FROM v_buku WHERE (judul LIKE '%kata%' OR penulis LIKE '%kata%') AND kategori = 'Novel';
-- Pinjam buku (7 hari):
--   INSERT INTO peminjaman (buku_id) VALUES (1);
-- Kembalikan buku:
--   UPDATE peminjaman SET tanggal_kembali = date('now') WHERE buku_id = 1 AND tanggal_kembali IS NULL;
-- Tambah buku:
--   INSERT INTO buku (judul, penulis, kategori_id) VALUES ('Judul', 'Penulis', 2);
-- Hapus dari katalog:
--   DELETE FROM buku WHERE id = 1;
-- Jumlah buku sedang dipinjam:
--   SELECT COUNT(*) FROM peminjaman WHERE tanggal_kembali IS NULL;
