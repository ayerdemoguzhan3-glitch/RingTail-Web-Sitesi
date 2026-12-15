# RingTail — Masaüstü sürümü

Bursa Uludağ Üniversitesi Grafik Tasarım ödevi. Figma'da tasarlanan RingTail kargo sitesinin çalışan HTML/CSS/JS sürümü. Bu paket her ekranda masaüstü düzeniyle açılır.

## Sayfalar

| Dosya | İçerik |
|---|---|
| `index.html` | Ana sayfa, hızlı fiyat teklifi formu, takip kutusu |
| `teklif.html` | Girilen ülke, paket tipi ve ağırlığa göre 3 hizmet seçeneği |
| `gonderi-olustur.html` | 5 adımlı gönderi oluşturma (Gönderici → Alıcı → Paket → Hizmet → Onay) |
| `takip.html` | 10 haneli numarayla kargo takibi (`takip.html?no=0123456789`) |
| `gonderilerim.html` | Giriş yapan kullanıcının gönderileri, filtreler |
| `destek.html` | İletişim bilgileri, sık sorulan sorular, iletişim formu |
| `kutu-3d.html` | Scroll ile açılan 3D kargo kutusu deneyimi |

## Nasıl çalışır?

- Bir sunucu yok. Veriler tarayıcıda tutuluyor (`localStorage`).
- Teklif formu girilen bilgilere göre fiyat hesaplar ve sonuç sayfasına gider.
- Oluşturulan gönderi 10 haneli bir takip numarası alır. Bu numara Kargo Takip sayfasında sorgulanabilir ve Gönderilerim listesine eklenir.
- Sistemde olmayan 10 haneli numaralar için örnek bir takip sonucu gösterilir. Aynı numara her zaman aynı sonucu verir.
- Giriş ve üye ol formları doğrulama yapar: e-posta ya da `05XXXXXXXXX` formatında telefon, en az 6 karakterli şifre.

## Görseller

Logo ve hero görseli Figma dosyasından alınıp `img/` klasörüne eklendi (`logo-koyu.png`, `logo.png`, `hero.jpg`).

## GitHub Pages ile yayınlama

1. Bu klasördeki tüm dosyaları reponun ana dizinine yükleyin (`index.html` en üstte olmalı).
2. Repo → **Settings → Pages** → Source: `Deploy from a branch`, Branch: `main` / `(root)` → Save.
3. Birkaç dakika sonra site `https://KULLANICIADI.github.io/ringtail/` adresinde açılır.
