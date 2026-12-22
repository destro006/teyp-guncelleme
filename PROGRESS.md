# PROGRESS.md — Teyp Tuş 9.1 (Sürüm Kodu 41 / Yayın 21) KC97 Fiziksel Donanım ve Deneyim Düzeltmeleri

Bu kontrol dosyası, KC97 fiziksel araç teybi üzerinde doğrulanan 6 kritik donanım/arayüz düzeltmesini ve arşiv koruyucu (`8.1` ve önceki APK yedeklerine dokunmayan) imzalı OTA yayın adımlarını takip eder.

## Hedef 6 Donanım & Deneyim Paketi (`9.1` / `versionCode="41"` / `Yayın 21`)
- [x] **1. "Konuş" Sesli Asistan -> Gerçek Google Gemini AI + Tam Teyp Komut Denetimi (Robotik TTS Kaldırıldı)**
  - Son değiştirilen dosyalar: `src/com/teyptus/app/GeminiKopru.java`, `src/com/teyptus/app/AsistanActivity.java`, `src/com/teyptus/app/Komut.java`, `src/com/teyptus/app/YerelZeka.java`, `src/com/teyptus/app/Yurutucu.java`
- [x] **2. Her Açılışta Garantili YouTube ve YouTube Music Arka Plan Otomatik Başlatma**
  - Son değiştirilen dosyalar: `src/com/teyptus/app/ArkaPlan.java`, `src/com/teyptus/app/EqAlici.java`, `src/com/teyptus/app/MedyaYayinAlici.java`, `src/com/teyptus/app/PanelActivity.java`
- [x] **3. Hıza Duyarlı Ses: Özelleştirilebilir "Merdiven" Kademe Ayarları + Mutlak Sessiz (Mute) Kilidi + Konum İzni Hapı**
  - Son değiştirilen dosyalar: `src/com/teyptus/app/HizSesMotoru.java`, `src/com/teyptus/app/SpeedVolumeCoreService.java`, `src/com/teyptus/app/AkustikYoneticisi.java`, `src/com/teyptus/app/AkustikActivity.java`, `assets/ui/akustik.html`
- [x] **4. Tekil Tuş Kaydı ("Bu Tuşu Kaydet") + Sağ Fiziksel Rotary Yakalama (Motion + MCU Sniffer + Kernel `/dev/input`)**
  - Son değiştirilen dosyalar: `src/com/teyptus/app/KernelInputReader.java`, `src/com/teyptus/app/HardwareInputEngine.java`, `src/com/teyptus/app/McuKeyReceiver.java`, `src/com/teyptus/app/TusService.java`, `src/com/teyptus/app/Rules.java`, `src/com/teyptus/app/KeysActivity.java`, `assets/ui/tus_kalibrasyon.html`
- [x] **5. İki Fiziksel Yuvarlak Düğme Arasındaki Alt Çubuk İçin 3D Cam Şerit + Canlı Kadran Oyuk Kalibrasyonu**
  - Son değiştirilen dosyalar: `src/com/teyptus/app/BarCover.java`, `src/com/teyptus/app/BarCoverWindow.java`, `src/com/teyptus/app/AltKadranServis.java`, `src/com/teyptus/app/KadranKalibrasyonActivity.java`, `assets/ui/kadran_kalibrasyon.html`
- [x] **6. Harici / Kablolu / BT Mikrofon Yönlendirme Kilidi (`MicRouteEnforcer`) ve Canlı Tık Testi (VU Metre)**
  - Son değiştirilen dosyalar: `src/com/teyptus/app/MicRouteModel.java`, `src/com/teyptus/app/MicRouteEnforcer.java`, `src/com/teyptus/app/MikrofonMotoru.java`, `src/com/teyptus/app/AramaSesi.java`, `src/com/teyptus/app/BtArastirmaActivity.java`, `assets/ui/bt_arastirma.html`, `src/com/teyptus/app/PanelActivity.java`
- [x] **7. Yıkıcı Olmayan Derleme, 214/214 JUnit Testi, Kriptografik İmzalama ve GitHub OTA Yayını (`Yayın 21` -> `apk/teyptus-41.apk`)**
  - Son değiştirilen dosyalar: `tools/yayinla.py`, `AndroidManifest.xml`, `yayin/ayarlar.json`, `guncelleme.json`, `kc97/guncelleme.json`, `apk/teyptus-41.apk`
