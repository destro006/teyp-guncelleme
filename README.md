# Teyp güncellemeleri

Teyp uygulaması her açılışta (en çok 15 dakikada bir) bu depodan `guncelleme.json` dosyasını okur.

- **Elle düzenlemeyin.** Bu dosyalar `destro006/teyp` deposundaki `tools/yayinla.py` ile üretilir ve imzalanır.
  İmzası tutmayan bir değişikliği uygulama reddeder (bu, birinin buraya zararlı dosya koymasını da engeller).
- `temalar/` — tema paketleri (yalnızca resim ve renk dosyası, kod yok).
- `apk/` — en son uygulama sürümü; uygulama "Yeni sürüm" der, kullanıcı onaylayınca kurulur.
- Bu depo **herkese açık** olmalı; cihazlar giriş yapmadan indirir. İçinde gizli bilgi yoktur.
