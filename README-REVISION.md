# FleetFuel CRUD – Revisi Normalisasi 3NF

## File yang direvisi
- `index.html`: keterangan penyimpanan diubah menjadi MySQL; struktur halaman tetap dipertahankan.
- `script.js`: Shipment ID tidak lagi menjadi input; Customer, Driver, Origin City, Destination City, dan Truck dipilih dari master data. Detail customer/truck/driver dan Route ID terisi otomatis.
- `style.css`: menambahkan style untuk field otomatis/readonly.
- `api/shipments.php`: CRUD menggunakan lima tabel 3NF dengan JOIN; Shipment ID dibuat otomatis oleh server; validasi truck terhadap origin city.
- `config/Table.php`: skema lima tabel 3NF, foreign key, dan `phone_number` UNIQUE pada Customer.
- `config/seed_3nf.sql`: sample data diambil dari lima sheet 3NF di Excel yang diunggah.
- `config/database.php`: konfigurasi koneksi lama dipertahankan (`fleetfuel_db`, root, tanpa password); sesuaikan jika konfigurasi lokal berbeda.

## Cara menjalankan
1. Jalankan XAMPP (Apache dan MySQL).
2. Buat database bernama `fleetfuel_db` di phpMyAdmin.
3. Import `config/Table.php` ke database `fleetfuel_db` untuk membuat tabel.
4. Import `config/seed_3nf.sql` untuk mengisi data sample dari sheet 3NF.
5. Pastikan folder project berada di `htdocs`, lalu buka `http://localhost/fleetfuel_crud_fixed/`.

> Jika sebelumnya sudah ada tabel `shipments_new`, tabel itu tidak dipakai lagi oleh API baru. Jangan menghapus database lama sebelum memastikan tidak ada data lain yang masih dibutuhkan. Skema baru membuat tabel `Customer`, `Truck`, `Driver`, `Route`, dan `Shipment`.

## Catatan keputusan desain
- `Shipment.shipment_id` adalah VARCHAR primary key dan dibuat otomatis oleh API dengan pola `LOAD` + 8 digit.
- `Customer.customer_id` tetap primary key. `Customer.phone_number` adalah UNIQUE alternate key, bukan primary key.
- Sheet `3NF_Customer` dari Excel tidak menyediakan nomor telepon. Karena itu kolom `phone_number` ditambahkan tetapi nilainya NULL sampai nomor telepon valid dimasukkan. UNIQUE di MySQL mengizinkan lebih dari satu NULL.
- Sheet `3NF_Truck` tidak memiliki `origin_city`. Agar dropdown Truck ID mengikuti Origin City tanpa mengubah struktur 3NF, daftar truck difilter dari hubungan historis `Shipment -> Route` berdasarkan origin city. Jika sebuah origin belum pernah memiliki shipment, dropdown bisa kosong.
- `seed_3nf.sql` hanya mengimpor data yang ada di lima sheet 3NF (sample workbook), bukan seluruh 85 ribu baris Hasil Merge.
- Beberapa kolom numerik disimpan sebagai VARCHAR agar nilai yang tersimpan di Excel tetap dapat diimpor apa adanya tanpa kehilangan format/terhenti oleh nilai anomali dalam workbook.

## Penting untuk demo
Tunjukkan bahwa:
1. Shipment ID tidak ada di form dan muncul otomatis setelah Save.
2. Customer ID dipilih dari daftar Customer, nama dan status terisi otomatis.
3. Setelah Origin City dipilih, daftar Truck ID berubah mengikuti truck yang tercatat untuk kota asal tersebut.
4. Destination City menentukan Route ID secara otomatis.
5. Data Shipment ditampilkan melalui JOIN ke empat tabel master, bukan disimpan ulang sebagai 22 kolom dalam satu tabel.
