# PROGRESS.md — Teyp Tuş 9.5 (Sürüm Kodu 45 / Yayın 25)

- [x] Taşıma sonrası "Bitti" ile ekranın kilitlenmesi: eski WebView'in (Chrome 69) savurma sonrası ilk dokunuşu yutması giderildi (`ana.js`); aynı motorda 0/5 → 5/5
- [x] Her ana ekran nesnesi %60–%200 boylanır: − / + düğmeleri, köşe tutamağı, iki parmak; 3D çerçeve de ölçeklenir, boy kalıcıdır (`ana.js`, `FreeCanvasModel`, `TasarimEkran`)
- [x] Ekolayzır tek yoldan uygulanır, oturumlar geneli susturmaz, takılı arama bilgisi kapatmaz, 40 ms çerçeve (`EqMotor`, `EqYol`, `SesHaritasi`, `SesDokumu`, `AramaSesi`)
- [x] Ses testi: dört yolu ton ve mikrofonla dener, duyamazsa kulakla sorar; sonuç QR köprüsündeki Sorun kaydı'na eklenir (`EqSinama`, `EqSinayici`, `eq.html`)
- [x] 254 JUnit, 27 ekran, 8 QR köprüsü, 4 widget, 6 ses testi denemesi ve 22 temada 3264 dokunma denetimi geçti; WebView denetimi temiz
- [ ] Gerçek teypte doğrulama (özellikle ekolayzırın duyulması: Ses testi)

---

# PROGRESS.md — Teyp Tuş 9.4 (Sürüm Kodu 44 / Yayın 24)

- [x] Ana ekrandaki "Hız ve Ses" paneli kaldırıldı; 20 tasarımlı, 4 boylu bağımsız hız göstergesi ve galerisi (`assets/ui/ana/hiz.js`, `ana.js`, `HizGosterge`, `TasarimEkran`)
- [x] Her nesne basılı tutup aynı dokunuşla taşınır; gizle, yerine koy, uygulama seç çubuğu (`ana.js`); kısayol çubukları ve Android widget'ları da (`WidgetHostKatmani`)
- [x] 3D temalarda resme gömülü çerçeve nesneyle taşınır (`panel3d.js`, `bos/`, `tools/skin-ana/bos.py`)
- [x] Kale temasında sayfa betiğinin durması düzeltildi
- [x] 245 JUnit, 27 ekran, 8 QR köprüsü, 4 widget testi ve 22 temada 1172 dokunma denetimi geçti; WebView denetimi temiz
- [ ] Gerçek teypte doğrulama

---

# PROGRESS.md — Teyp Tuş 9.3 (Sürüm Kodu 43 / Yayın 23)

- [x] Müzik çalarken EQ ekranının kapanması: arka planda müzik uyandırma artık ana ekranı açık ekranın üstüne getirmiyor (`Uygulama`, `EkranTakip`, `YtmArkaPlan`, `ArkaPlan`); spektrum tamponu bellek taşması giderildi (`EqMotor`, `Spektrum`)
- [x] Çökme kaydı, güvenli kip ve WebView çökmesinde yalnız o ekranın yenilenmesi (`CokmeKaydi`, `CokmeKarari`, `YerelKaynak`)
- [x] Telefondan fare ve klavye, sorun kaydı kartı, artan PIN kilidi (`FareModel`, `FareServisi`, `QrKopruServis`, `qr_mobil.html`)
- [x] 241 JUnit testi, 27 ekran testi ve 8 QR köprüsü testi geçti; WebView denetimi temiz
- [ ] Gerçek teypte doğrulama

---

# PROGRESS.md — Teyp Tuş 9.2 (Sürüm Kodu 42 / Yayın 22) Tam Kapsamlı Üretim Yenilemesi (Production Overhaul)

Bu dosya, 7 ana mimari sütunu kapsayan üretim sınıfı yenileme adımlarını ve yıkıcı olmayan (`8.1` ve önceki sürümleri koruyan) imzalı OTA yayın kontrol noktalarını takip eder.

## Kontrol Noktaları (`Teyp Tuş 9.2` / `versionCode="42"` / `Yayın 22`)
- [x] **1. Mevcut Kod Tabanı ve 7 Modül Kök Neden Denetimi**
  - Tüm mevcut servisler (`EqMotor`, `MicRouteEnforcer`, `SpeedVolumeCoreService`, `ArkaPlan`, `DinamikAdaServis`, `ObdMotoru`, `QrKopruServis`, `MagazaActivity`, `TasarimEkran`) tarandı.
- [x] **2. Hibrit DSP 20 İşlevsel EQ Teması, EMA Merdiven Hız-Ses ve Gelişmiş Dinamik Müzik Adası**
  - Son değiştirilen dosyalar: `src/com/teyptus/app/EqTemaProfil.java`, `src/com/teyptus/app/MagazaActivity.java`, `src/com/teyptus/app/HizSesMotoru.java`, `src/com/teyptus/app/SpeedVolumeCoreService.java`, `src/com/teyptus/app/BtKopru.java`, `src/com/teyptus/app/DinamikAdaPolitikasi.java`, `src/com/teyptus/app/DinamikAdaGorunum.java`, `src/com/teyptus/app/DinamikAdaServis.java`
- [x] **3. Evrensel Yerel Android `AppWidgetHost` ve Modüler Dock Oluşturucu / Yıkıcı**
  - Son değiştirilen dosyalar: `src/com/teyptus/app/WidgetYerlesimModel.java`, `src/com/teyptus/app/WidgetHostKatmani.java`, `src/com/teyptus/app/DockInsaModel.java`, `src/com/teyptus/app/Dock.java`, `src/com/teyptus/app/Prefs.java`, `src/com/teyptus/app/HomeActivity.java`, `src/com/teyptus/app/TasarimEkran.java`, `assets/ui/ana/ana.js`
- [x] **4. OBDocker Sınıfı OBD-II Paketi, RSSI/PIN Tarayıcı, Demo Modu, Tanı Raporları, Türkçe Tamir Rehberi, HUD & 0-100**
  - Son değiştirilen dosyalar: `src/com/teyptus/app/ObdTamirRehberi.java`, `src/com/teyptus/app/ObdProtokol.java`, `src/com/teyptus/app/ObdServis.java`, `src/com/teyptus/app/ObdMotoru.java`, `src/com/teyptus/app/AracActivity.java`, `assets/ui/arac.html`
- [x] **5. App Hub Pro Eklentileri (Canlı İnternet Radyo, USB DVR Kamera, Akustik Amfi Kontrolcüsü) ve Tam Telefon Kumandalı QR Köprüsü**
  - Son değiştirilen dosyalar: `src/com/teyptus/app/RadyoServis.java`, `src/com/teyptus/app/RadyoActivity.java`, `assets/ui/radyo.html`, `src/com/teyptus/app/DvrKameraActivity.java`, `src/com/teyptus/app/AmfiKontrolActivity.java`, `assets/ui/amfi_kontrol.html`, `src/com/teyptus/app/QrKopruServis.java`, `assets/ui/qr_mobil.html`, `src/com/teyptus/app/MagazaActivity.java`, `AndroidManifest.xml`
- [x] **6. JUnit Birim Testleri, Eski WebView Denetimi, Kriptografik İmzalama ve Canlı GitHub OTA Yayını (`Yayın 22`)**
  - Son değiştirilen dosyalar: `test/com/teyptus/app/ProductionOverhaulV92Test.java`, `test.sh`, `AndroidManifest.xml`, `yayin/ayarlar.json`, `guncelleme.json`, `kc97/guncelleme.json`, `apk/teyptus-42.apk` (220/220 JUnit testi ve `eski-webview.py` temiz)
