# GEMINI.md — Teyp & OTA Otomatik Güncelleme Zorunlu İş Akışı Kuralları

Bu belge, `teyp-guncelleme` (OTA dağıtım deposu) ve `destro006/teyp` (kaynak kod deposu) üzerindeki tüm geliştirme, derleme, imzalama ve yayınlama adımlarında **istisnasız uygulanacak zorunlu mühendislik kurallarını** tanımlar.

---

## 1. Sistem Mimarisi (İki Depolu & Çift İmzalı OTA Yapısı)

1. **OTA Yayın Deposu (`destro006/teyp-guncelleme` — `main` branch, `public`):**
   - Araçtaki teyp uygulaması (`com.teyptus.app`) açılışta ve en sık 15 dakikada bir (veya Teyp Mağazası açıldığında) doğrudan şu GitHub Raw kök adresini kontrol eder:
     - Kök URL (`Updater.BASE`): `https://raw.githubusercontent.com/destro006/teyp-guncelleme/main/`
     - Manifest: `https://raw.githubusercontent.com/destro006/teyp-guncelleme/main/guncelleme.json`
     - İmza: `https://raw.githubusercontent.com/destro006/teyp-guncelleme/main/guncelleme.json.sig`
   - Depo içeriği:
     - `guncelleme.json` & `guncelleme.json.sig`: ECDSA P-256 (`SHA256withECDSA`) ile imzalanmış ana OTA ve Mağaza kataloğu.
     - `apk/teyptus-<versionCode>.apk`: Ana Teyp Tuş uygulaması kurulum paketi.
     - `magaza/`: 22 tema paketi (`tema-<id>-<surum>.zip`), 20 EQ sahnesi paketi (`eq-<id>-<surum>.zip`), önizleme görselleri (`magaza/onizleme/`) ve 15 bağımsız araç içi yazılım APK'sı (`magaza/uygulama/com.teyptus.<ad>-<surumKodu>.apk`).
     - `temalar/`: Sürüm 7.4 ve öncesi teyp kurulumlarıyla geriye dönük uyumluluk için korunan tema ZIP paketleri.

2. **Kaynak Kod Deposu (`destro006/teyp` — `main` branch, `private`):**
   - Ana uygulamanın (`src/com/teyptus/app/`), WebView arayüzlerinin (`assets/ui/`), 15 mağaza yazılımının (`uygulamalar/`), birim testlerinin (`test/`), APK derleme betiklerinin (`build.sh`, `tools/uygulama.py`, `tools/paketler.py`) ve OTA yayın/imzalama aracının (`tools/yayinla.py`) bulunduğu ana kaynak depodur.

---

## 2. Ekran Düzeni ve Çalışan Özellikleri Koruma Kuralları (1024×768)

- **Hedef Ekran Ölçüsü:** Teyp referans ekranı **1024×768** pikseldir. Alttaki **60 px** ölü alan (`--alt-bosluk`) düşüldüğünde aktif sahne **1024×708** (`assets/ui/sigdir.js` ve `assets/ui/ana/ana.js`) olarak ölçeklenir.
- **Bozulmazlık İlkesi:**
  - Mevcut 1024×768 / 1024×708 yerleşim düzeni, kenar dock kipleri (`yan`, `alt`, `ustalt`, `izgara`), 22 tema (11 klasik cam + 11 adet 3D kristal cam) ve 20 EQ sahnesi kesinlikle bozulmaz.
  - Dokunma hedefleri en az **64 px**, metin boyutu en az **13 px**, yazı/zemin kontrastı en az **4.5:1** olarak korunur.
  - Eski Android System WebView uyumluluğu (`inset`, flex `gap` yedeği vb.) gözetilir.
  - Hiçbir dosyada yarım kod, `TODO` veya placeholder bırakılmaz; tüm değişiklikler uçtan uca tam yazılır ve test edilir.

---

## 3. Zorunlu Geliştirme, Sürümleme, Derleme ve GitHub Push İş Akışı

Kullanıcı yeni bir özellik, arayüz değişikliği veya hata düzeltmesi istediğinde **değişiklik asla sadece lokalde bırakılmaz**. Her görev sonunda aşağıdaki adımlar sırasıyla ve otomatik olarak uygulanır:

### Adım 1 — Kök Neden Analizi, Tam Kod ve Test
1. İlgili tüm Java, HTML/CSS/JS ve yapılandırma dosyaları (`destro006/teyp` üzerinde) taranır.
2. Değişiklik mevcut 1024×768 ekran düzenini ve çalışan özellikleri bozmadan eksiksiz uygulanır.
3. Derleme ve test kontrolleri (`test.sh` / JUnit / WebView uyumluluk kontrolleri) çalıştırılarak hatasız geçtiği doğrulanır.

### Adım 2 — Otomatik Versiyon Artırma (Zorunlu)
Teybin yeni sürümü algılayıp indirmesi için ilgili sürüm numaraları otomatik artırılır:
- **Ana Uygulama (`Teyp Tuş`) değiştiyse:**
  - `AndroidManifest.xml` içindeki `android:versionCode` değeri `+1` artırılır (örn. `23` → `24`).
  - `AndroidManifest.xml` içindeki `android:versionName` artırılır (örn. `"7.7"` → `"7.8"`).
  - `yayin/ayarlar.json` içindeki `"surumNotlari"` alanı yapılan değişikliği açıklayacak şekilde güncellenir.
- **Mağaza Yazılımları (`com.teyptus.<ad>`) değiştiyse:**
  - İlgili `uygulamalar/<ad>/AndroidManifest.xml` dosyasındaki `android:versionCode` (`+1`) ve `android:versionName` artırılır.
- **Tema veya EQ Paketi değiştiyse:**
  - `tools/yayinla.py` içerik SHA-256 özetini (`icerik`) hesaplayarak değişen paketin `surum` numarasını otomatik `+1` artırır.
- **OTA Yayın Sürümü (`guncelleme.json` -> `"surum"`):**
  - `tools/yayinla.py` her yayında kök `"surum"` değerini otomatik `+1` artırır (`Updater.java` eşit/düşük yayın sürümünü güvenlik gereği reddeder).

### Adım 3 — APK Derleme ve İmzalı OTA Paketi Üretimi
- **APK İmza Kuralı:** Hem ana APK (`TeypTus.apk`) hem de mağaza yazılımları mutlaka mevcut `keystore/teyp-tus.jks` anahtarıyla (Sertifika SHA-256: `b912a0793bb8b0b54a9fbb3255562ffb167143f1731a10daa2d1066011db4bb7`) imzalanır. Kurulu teyplerle imza çakışması (`INSTALL_FAILED_UPDATE_INCOMPATIBLE`) olmaması için **asla rastgele yeni keystore üretilmez**.
- **Manifest İmza Kuralı:** `guncelleme.json` ve `guncelleme.json.sig` **asla elle düzenlenmez**; daima `keystore/guncelleme-anahtar.pem` (ECDSA P-256 özel anahtarı; APK içindeki `Signatures.UPDATE_KEY` açık anahtarının karşılığı) kullanılarak `python tools/yayinla.py <teyp-guncelleme-dizini> [--apk TeypTus.apk]` komutuyla üretilir ve imzalanır.
- **Windows Satır Sonu (LF) Bütünlüğü:** İmza doğrulaması `guncelleme.json` dosyasının birebir ham baytları üzerinden yapıldığı için dosya daima UTF-8 + `LF` (`\n`, BOM'suz) olarak yazılır ve Git'e bayt-birebir (`core.autocrlf=false`) gönderilir; `CRLF` dönüşümü imzayı bozacağından kesinlikle engellenir.

### Adım 4 — Doğrudan GitHub Push (`origin main`)
1. Kaynak kod değişiklikleri `destro006/teyp` (`main`) deposuna anlamlı bir Türkçe commit mesajıyla gönderilir.
2. `teyp-guncelleme` klasöründeki üretilmiş tüm yeni/güncel OTA dosyaları (`guncelleme.json`, `guncelleme.json.sig`, `apk/teyptus-<yeniKod>.apk`, varsa `magaza/` ve `temalar/` paketleri):
   ```bash
   git add -A
   git commit -m "Yayın <yeniSurum>: Teyp Tuş <versionName> (<versionCode>) — <özet>"
   git push origin main
   ```
   adımlarıyla doğrudan GitHub `main` dalına gönderilir ki araçtaki teyp güncellemeyi anında çekebilsin.

---

## 4. Güvenlik Kuralları
- Git remote adreslerinde veya ortam değişkenlerinde bulunan hiçbir GitHub erişim anahtarı (PAT / token) terminal çıktısında veya kullanıcı raporlarında **açık olarak yazdırılmaz**.
- Özel imzalama anahtarları (`keystore/teyp-tus.jks`, `keystore/guncelleme-anahtar.pem`) kesinlikle açık `teyp-guncelleme` deposuna commit edilmez.
