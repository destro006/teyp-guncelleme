# PROGRESS.md — Teyp Tuş 9.0.1 (Sürüm Kodu 40 / Yayın 20) Tam Sistem Yenilemesi ve KC97 OTA Geçiş Düzeltmesi

Bu dosya, 6 ana mühendislik hedefinin kök neden onarımlarını ve `8.4-kc97-test38` -> `9.0.1 (40)` OTA kurulum düzeltmesini takip eder.

## Faz 1: Kök Neden Denetimi
- [x] Tüm dallar (`origin/main`, `origin/feature/kc97-dot-chatgpt`, `origin/claude/kc97-test38`) ve `destro006/teyp-guncelleme` incelendi; bozulan tüm bağlantılar ve sahte/boş (`stub`) bırakılan sınıflar tespit edildi.

## Faz 2: Modüler Uygulama Kontrol Noktaları
- [x] **1. Ana Ekran Temizliği, Dinamik Kenar Dock'ları (`+` Yuva Onarımı) ve Serbest Sürükle-Bırak Tuvali**
  - Son değiştirilen dosyalar: `assets/ui/ana/ana.js`, `src/com/teyptus/app/HomeActivity.java`, `src/com/teyptus/app/TasarimEkran.java`, `src/com/teyptus/app/Dock.java`, `src/com/teyptus/app/FreeCanvasModel.java`
- [x] **2. YouTube Music Sessiz Arka Plan Başlatma ve Gerçek Zamanlı Orta Oynatma Çubuğu**
  - Son değiştirilen dosyalar: `src/com/teyptus/app/StateStream.java`, `src/com/teyptus/app/MedyaDeposu.java`, `src/com/teyptus/app/MedyaYayinAlici.java`, `src/com/teyptus/app/ArkaPlan.java`, `src/com/teyptus/app/EqAlici.java`
- [x] **3. Döner Düğmeler (Rotary) ve Fiziksel Tuş Kalibrasyon Motoru**
  - Son değiştirilen dosyalar: `src/com/teyptus/app/HardwareInputEngine.java`, `src/com/teyptus/app/McuKeyReceiver.java`, `src/com/teyptus/app/TusService.java`, `src/com/teyptus/app/KeyLog.java`, `src/com/teyptus/app/Rules.java`, `src/com/teyptus/app/Actions.java`, `src/com/teyptus/app/KeysActivity.java`, `assets/ui/tus_kalibrasyon.html`
- [x] **4. Mağaza Eklentisi: "Bluetooth Araştırma Modülü" (Derin Donanım & Mikrofon Analizörü)**
  - Son değiştirilen dosyalar: `src/com/teyptus/app/BtResearchAnalyzer.java`, `src/com/teyptus/app/BtArastirmaActivity.java`, `assets/ui/bt_arastirma.html`, `src/com/teyptus/app/MagazaActivity.java`, `assets/ui/magaza.html`
- [x] **5. DSP Amplifikatör ve Yerleşik Teyp Ekolayzır Köprüsü**
  - Son değiştirilen dosyalar: `src/com/teyptus/app/Eq.java`, `src/com/teyptus/app/EqTemaProfil.java`, `src/com/teyptus/app/EqMotor.java`, `src/com/teyptus/app/TeypYerelEqKopru.java`, `src/com/teyptus/app/McuDspModel.java`, `src/com/teyptus/app/McuDspKopru.java`, `src/com/teyptus/app/EqActivity.java`, `assets/ui/eq.html`
- [x] **6. "Hız ve Ses" Modülünün Çekirdek Sisteme ve Ana Ekran Kartına Tam Entegrasyonu**
  - Son değiştirilen dosyalar: `src/com/teyptus/app/SpeedVolumeCoreService.java`, `src/com/teyptus/app/AkustikYoneticisi.java`, `src/com/teyptus/app/TasarimEkran.java`, `assets/ui/ana/ana.js`

## Faz 3: Derleme, Doğrulama ve KC97 OTA Geçiş Onarımı (`9.0.1` / `40` / `Yayın 20`)
- [x] `8.4-kc97-test38` içindeki `OtaCache.eligible` (`a.file.startsWith("apk/")`) ve `BackgroundPolicy.live` saat farkı kontrolü düzeltildi (`tools/yayinla.py`, `src/com/teyptus/app/AppInstaller.java`, `src/com/teyptus/app/InstallReceiver.java`)
- [x] `versionCode="40"`, `versionName="9.0.1"` sürüm artışı, 209 JUnit testi, `teyp-tus.jks` (`b912a079...`) ile imzalama, `guncelleme.json` ve `kc97/guncelleme.json` (Yayın 20 -> `apk/teyptus-40.apk`) imzalama ve GitHub `origin main` push
