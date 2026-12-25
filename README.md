# PDF Atölyesi v1.0.0
![PDF Atölyesi ana ekranı](ana-ekran.png)

## v1.0.0 • İlk kullanım

Ana ekrandaki 12 aracı kategoriye göre süzün. Bir kartı seçtiğinizde gerekiyorsa dosya seçici açılır. Editörde sol üstteki logoyla ana ekrana dönebilirsiniz. Açık belge yeni bir dosyayla değiştirilene veya sekme kapatılana kadar bellekte kalır.

F1 ile yardım ve kısayolları görüntüleyin. Sağ üstteki tema düğmesi açık ve koyu görünüm arasında geçiş yapar. Depolamaya izin verilirse tercih hatırlanır. Ayrıntılar için [Türkçe kullanım kılavuzuna](KILAVUZ.md) bakın.

## GitHub Pages paketi

1. ZIP içeriğini ayrı bir klasöre çıkarın. Klasördeki index.html doğrudan kullanılabilir. Derleme veya sunucu kurulumu gerekmez.
2. GitHub Desktop ile tüm paket içeriğini deponun köküne ekleyin. Kaynakları, fonts, licenses ve LICENSE dosyalarını dahil edin. Özel PDF, fotoğraf, Excel verileri ve çıktıları depoya eklemeyin.
3. Değişiklikleri kaydedip GitHub'a gönderin. Depodaki Pages ayarlarından yayın için ana dalın kökünü seçin. Oluşan adresi açıp bir örnek dosya ile deneyin.
4. Web sürümünü ilk açarken yaklaşık 30 MB indirilir. İnternet olmadan başlatmak için ZIP paketindeki index.html dosyasını yerel olarak açın.

## Düzenleyici

ZIP içeriğini çıkarın. index.html dosyasını güncel Chrome veya Edge ile açın. Kurulum gerekmez. GitHub Pages için paketin içeriğini depo köküne koyun.

1. PDF veya görsel seç düğmesiyle belgeyi açın. WebP, JPG ve PNG görseller tek sayfalık PDF olarak açılır. Görsellerde doğrudan OCR modu etkinleşir.
2. Bir satıra tıklayın. Metni ve biçimi ayarlayın.
3. Değişikliği uygula düğmesine basın. Her satır için tekrarlayın.
4. Görünümü kontrol edin ve Kopyayı indir düğmesine basın. Uygulanmamış girişler dosyaya yazılmaz.

Belge cihazda işlenir. Sekmeyi kapatmak oturumu sonlandırır. Geri alma geçmişi son 12 işlemle ve yaklaşık 100 MB ile sınırlıdır.

## Kapsam

Satır ve kelime modları seçilebilir metin içindir. MuPDF satırı belirler. Dar bir alanda eski yazıyı kaldırır, yeni metni aynı başlangıç noktasına yazar. Metin çıkarma sırası değişebilir. Liberation Sans, Serif ve Mono kullanılabilir. Karışık biçimli satırlar tek biçime dönüşür. Otomatik paragraf akışı, parola açma ve form alanı düzenleme yoktur. Tablolarda, grafiklerde, üst üste binen metinlerde ve büyük puntolarda taşmaları kontrol edin. İmzalar geçersiz kalabilir. Gizli veri temizleme amacıyla kullanmayın. Yalnızca güvendiğiniz belgeleri açın.

## Geliştirme

Node.js ile npm ci ve ardından node build.cjs çalıştırın. layout.html, app.js, fonts ve MuPDF WASM tek bir index.html dosyasında paketlenir. Yayında kaynak dosyalarını ve lisansları da sunun.

Kod GNU AGPL v3 kapsamındadır. LICENSE dosyasına bakın. MuPDF 1.26.4 © Artifex Software, Inc. AGPL v3. Kaynak https://mupdf.com/releases/ ve https://github.com/ArtifexSoftware/mupdf.js
Liberation yazı tiplerinin lisansı fonts/LICENSE dosyasındadır.

## Grafik etiketleri

Sağdaki Seçim biçimi menüsünden Grafik etiketi / kelime seçin. Boşluklarla ayrılan sayı ve kelimeler tek tek seçilir. Döndürülmüş yatay yazıların yönü korunur. Uzun etiketler mevcut alana sığdırılır. Yazı ve grafik verisi ayrı olduğundan etiketi değiştirmek sütun boyunu veya veri kaynağını değiştirmez.

Resim veya çizime dönüştürülmüş yazılar için Görsel üzerine yaz seçin. Etiketin çevresine fareyle bir kutu çizin. Kaplama rengini, yazı yönünü ve metni belirleyin. Kaplama kutunun içindeki arka planı ve çizgileri de örter. Bu işlem OCR yapmaz. Eski içerik PDF içinde kalır. Gizli bilgi kaldırma amacıyla kullanmayın.

## Türkçe OCR ile grafik düzenleme

1. Sayfayı açın. Seçim biçimi menüsünde “OCR • Görselden metin tanı” seçin.
2. Kesik çizgili görselin içine bir kez tıklayın veya fareyle tek bir satırın çevresine kutu çizin.
3. Yeşil kutulardan birine tıklayın. Tanınan metni aslıyla karşılaştırın. Nokta, virgül, eşittir, küçük sayılar ve özel karakterler hatalı okunabilir.
4. Yazıyı, boyutu ve kaplama rengini kontrol edin. Değişikliği uygulayın. Bir başka etiketi değiştirmek için tekrar tarayın. Hatalı alan seçimlerinde Görsel üzerine yaz moduna geçin.
5. Sonucu inceleyin ve kopyayı indirin.

OCR yalnızca seçilen görseldeki metinleri düzenlemeye yardımcı olur. Tüm belgeyi aranabilir hale getirmez. Koyu yazı ve açık zemin için ayarlanmıştır. Renkli yazıları ve küçük etiketleri atlayabilir. Yeni metin PDF metni olarak eklenir. Eski görsel korunur ve bölgesel olarak örtülür. Kaplama çizgileri de örtebilir. Sütunlar, tablodaki veriler ve hesaplamalar otomatik değişmez.

Tesseract.js, Tesseract.js-core ve tur.traineddata (tessdata_fast, Apache 2.0) pakete dahildir. Lisanslar licenses klasöründedir. Tarama cihazınızda, internet gerekmeden yapılır. Kaynaklar https://github.com/naptha/tesseract.js ve https://github.com/tesseract-ocr/tessdata_fast

## v0.3.0 • Tarama sonrası seçim

OCR seçimi varsayılan olarak Satır modunda açılır. Aynı taramanın sonuçlarında aşağıdaki modlar arasında geçiş yapılabilir. Mod değiştirmeden önce düzenlemeyi uygulayın. Sayfa veya belge içeriği değişirse yeniden tarayın.

- Satır yakın kelimeleri soldan sağa birleştirir. Geniş boşluklar ayrı alanlar oluşturur.
- Kelime tek etiketi seçer. Çift tıklama satırı seçer.
- Paragraf birbirine yakın, benzer yükseklikte ve sol kenarları hizalı satırları gruplar. Tahmini grupları kontrol edin.
- Serbest seçimde kelimelere tek tek tıklayarak ekleyin veya çıkarın. Ctrl veya Command ile diğer modlarda da seçimi değiştirebilirsiniz.
- Sayısal değer yalnızca bağımsız sayıları, ondalıkları ve yüzdeleri gösterir. Harf içeren etiketler için Kelime kullanın.

Taramadan sonra kutu sürüklemek kelime seçer. Başka bir bölgeyi okutmak için Yeni alan tara düğmesine basın. Esc seçimi iptal eder. Bitişik kelimeler tek alanda düzenlenir. Ayrı seçimler ve paragraflar için her alanı kendi satırında tutun. Metin otomatik küçülür, satır sayısı sabit kalır. Yanlış okunan işaretleri uygulamadan önce düzeltin.

## v0.4.0 • Sayfada düzenleme

Seçimin yanında açılan çubukta doğrudan yazın. Metin sağ panelle eşzamanlı değişir. Yazmaya kısa bir ara verdiğinizde uygulama geçici bir PDF oluşturur ve sayfayı yeniden gösterir. Büyük belgelerde önizleme gecikebilir. Çubuktaki onay işareti veya çubukta Enter düzenlemeyi uygular. Esc ya da çarpı önizlemeyi kapatır. Kopyayı indirmeden önce değişiklikleri uygulayın.

Çubuğun taşıma simgesini sürükleyerek yazıyı taşıyın. Mavi köşeler alanı boyutlandırır. Yazı alana sığacak şekilde küçülebilir. Büyütmek için puntoyu da ayarlayın. Konumu sıfırla kutuları ilk yerlerine döndürür. Çoklu OCR seçiminde çubuktaki ↕ ile satır değiştirin. Her satır kendi kutusuna yazılır.

Seçilebilir PDF yazılarında kaynak font adı gösterilir. Uygulama kalınlık, eğim, renk ve yazı tipi ailesini PDF'den alır. Görsellerde yazı ve zemin rengi piksellerden örneklenir. OCR yazı tipi ailesi ve boyutu yaklaşık olarak hesaplanır. Özgün fontun aynısı garanti edilmez. Farklı renkler içeren seçimlerde ilk kutunun renkleri kullanılır. Düz olmayan zeminde ve çizgilerin yakınında görünümü kontrol edin. Görseldeki eski yazının kaplaması kutu taşınsa da başlangıç yerinde kalır.

## v0.5.0 • Araç çubuğu ve sayfalar

Sol şeritteki küçük resimlerden birine tıklayarak sayfa değiştirin. Şeridi üstteki ilk düğmeyle açıp kapatabilirsiniz. Araç veya sayfa değiştirmeden önce bekleyen düzenlemeyi onaylayın.

- + Metin aracını seçin ve sayfada tıklayın veya bir dikdörtgen çizin. Yeni metnin zemini şeffaftır. Çubukta yazıp sağ panelde sol, orta veya sağ hizalama seçin.
- Görsel düğmesiyle PNG, JPG veya WebP ekleyin. Görselin en boy oranı korunur. Taşıma ve boyutlandırmayı onaydan önce yapın. Onaydan sonra konumu değiştirmek için geri alıp yeniden ekleyin.
- Düzenleme çubuğundayken Alt ve yön tuşlarıyla 1 punto, Alt + Shift ve yön tuşlarıyla 10 punto hareket edin.
- TTF / OTF yükle düğmesiyle kullanma hakkınız olan fontu seçin. Yüklenen font oturum boyunca listede kalır. PDF işaretli seçenekler geçerli sayfadaki okunabilen gömülü fontlardır. Eksik karakterli alt kümelerde başka bir font seçin. Yüklenen veya gömülü fontun kendi stili kullanılır. Her font biçimi desteklenmeyebilir.
- Bul ve değiştir penceresinde geçerli sayfayı veya tüm belgeyi seçin. Bul düğmesine basın. Değiştirmek istemediğiniz satırların işaretini kaldırın. Seçilen her satırdaki bütün eşleşmeler değişir. İşlemi tek adımda geri alabilirsiniz.

Arama satır içindeki seçilebilir PDF metinlerinde büyük ve küçük harfe duyarlıdır. Görseldeki yazılar için OCR kullanın. Toplu işlem her satırı başındaki biçime yakın bir Liberation fontuyla yeniden yazar. Yeni metin daha uzunsa punto küçülebilir. Boş metinle toplu silme desteklenmez. Aynı satırda birden çok biçim varsa sonuçları özellikle kontrol edin. Bu araç gizli bilgi temizleme amacıyla kullanılmamalıdır.

## v0.6.0 • Sayfa yönetimi

Sol panelde küçük resme tıklayarak sayfayı seçin. Dar ekranlarda sayfa araçlarını görmek için düğme sırasını yatay kaydırabilirsiniz. Bekleyen metin veya görsel düzenlemesini önce onaylayın.

- Döndürme okları seçilen sayfayı 90° sola veya sağa döndürür.
- Yukarı ve aşağı okları bir sıra taşır. Küçük resme odaklanıp Alt + Yukarı veya Alt + Aşağı kullanabilirsiniz.
- Sayfa küçük resmini hedef sıradaki küçük resme sürükleyip bırakın. Diğer sayfaların kendi aralarındaki sıra korunur. Uzun belgelerde Sıraya taşı ile doğrudan hedef sıra numarasını girin.
- Çoğalt, seçilen sayfanın hemen sonrasına bir kopya ekler. Kopyada açıklamalar ve form alanları sabit görünüme dönüşebilir. Bağlantıların ve form davranışlarının korunması garanti edilmez.
- Boş sayfa seçilen sayfanın hemen sonrasına aynı görünür boyutta ve yönde bir sayfa ekler. + Metin veya Görsel ile içerik ekleyebilirsiniz.
- Sayfayı sil onay ister. Belgedeki son sayfa silinemez.

İşlemler oturumun geri alma geçmişine eklenir. Geri al veya Yinele ile son değişiklikleri kontrol edip Kopyayı indir ile yeni bir PDF oluşturun. Sayfalar yeniden sıralanınca sayfanın içinde yazılı numaralar, içindekiler ve metinler kendiliğinden değişmez. İmzalı belgelerde imza geçerliliği etkilenebilir.

## v0.7.0 • Birleştirme ve ayırma

**Birleştir** ile başlangıç ekranından birden fazla PDF ekleyin. Bir belge açıksa uygulanmış değişiklikleriyle birlikte ilk sırada görünür. Listeyi sürükleyerek veya oklarla sıralayın. × dosyayı yalnızca listeden kaldırır. En az iki dosya seçin. Birleştir ve indir yeni PDF oluşturur. Açık çalışma değişmez.

**Ayır / Dışa aktar** bölümünde tüm sayfaları, sayfa numaralarını veya aralıkları kullanın. Örneğin 1-3, 6, 9-10. Kutucuklarla seçim için Sayfaları işaretle bölümünü açın. Metin kutusunda yazdığınız sıra korunur. Tekrarlanan numaralar bir kez alınır.

- Her sayfa ayrı PDF ile seçilen her sayfa için bir dosya üretilir.
- Seçilenler tek PDF ile tek bir çıktı üretilir.
- Gruplara ayır ile seçilmiş sıradan eşit sayıda sayfa alınır. Örneğin 5 sayfayı 2'li ayırmak 2, 2 ve 1 sayfalık üç PDF verir.
- Adları önizle ile dosya listesini inceleyin. Bir çıktı PDF, birden fazla çıktı ZIP olarak indirilir. PDF dosyaları ZIP içinde yeniden sıkıştırılmaz.

**Sayfadaki metinden adlandır** seçeneğini açın. Örnek sayfadaki öğrenci adının çevresine dar bir dikdörtgen çizin. Alan sayfa genişlik ve yüksekliğine oranla diğer sayfalara uygulanır. Her çıktı için yalnızca ilk sayfa okunur. İsimler farklı konumlardaysa belgeleri şablona göre ayrı işleyin. Metin yoksa isteğe bağlı olarak çevrimdışı Türkçe OCR kullanılır. OCR tek satır okumaya ayarlıdır. Okunamayan adlara numaralı dosya adı atanır. Windows ile uyumsuz karakterler temizlenir, tekrarlar numaralandırılır. Önizlemede adları elle düzeltebilirsiniz. Özellikle OCR sonuçlarını ve öğrenci eşleşmelerini paylaşmadan önce kontrol edin.

**Sınırlar** • Şifre korumalı PDF'lerin parolasız kopyalarını kullanın. Dışa aktarılan ve birleştirilen sayfalarda etkileşimli form ve notlar sabit görünüme dönüşebilir. Bağlantılar, imzalar, yer imleri ve belge ekleri korunmayabilir. İşlemler tarayıcı belleğini kullanır. Çok büyük belgeleri küçük gruplar halinde işleyin. Dosya adları da kişisel bilgi içerebilir.

ZIP desteği fflate 0.8.2 ile sağlanır. MIT lisansı licenses/fflate.txt dosyasındadır.

## v0.8.0 • Yazdırma

Belgeyi açın, bekleyen değişiklikleri uygulayın ve Yazdır düğmesini veya Ctrl+P kısayolunu kullanın. Mac için ⌘+P desteklenir. Tüm sayfalar, geçerli sayfa veya 1-3, 5 gibi özel bir aralık seçilebilir. Birden çok kez girilen sayfa bir kez yazdırılır.

- Yazdır seçeneği sayfaları 150 veya 300 dpi görüntüler halinde hazırlayıp tarayıcının yazdırma penceresini açar. Seçimi uygulamada yaptıysanız yazıcı ekranında tüm sayfaları seçili bırakın. Kâğıt boyutunu, yönünü ve kenarlardaki içeriği baskı önizlemesinden kontrol edin. Çift taraflı baskı, renk, kopya sayısı ve yazıcı tercihi tarayıcıya ve yazıcıya bağlıdır.
- PDF olarak aç seçeneği belgeyi veya seçilen sayfaları yeni sekmeye gönderir. Tarayıcınızın PDF ayarına göre dosya indirilebilir. Bu yöntem metin ve çizimleri korur. Uzun belgelerde ve farklı boyutlardaki sayfalarda tercih edebilirsiniz. PDF görüntüleyicinin yazdırma simgesini kullanın.

## Görsel dönüşümleri

**PDF → JPG / PNG / WebP** için Dönüştür düğmesini kullanın. Uygulanmış değişiklikler içeren açık belge otomatik eklenir. Dosyaları oklarla veya sürükleyerek sıralayın. Çoklu PDF'lerde sayfalar liste sırasına göre tek dizi halinde numaralandırılır. Çıktı ayarlarına geçin, biçimi, dpi değerini ve sayfaları seçin. JPG ve WebP kalitesi ayarlanabilir. PNG kayıpsızdır. WebP için dpi piksel boyutunu belirler, çözünürlük etiketi korunmayabilir. Açık belgeyi doğrudan Ayır / Dışa aktar üzerinden de dönüştürebilirsiniz.

Öğrenci adlarıyla görsel çıktı için Sayfadaki metinden adlandır seçeneğini kullanın, ad alanını çizin, Adları önizle düğmesine tıklayın ve adları doğrulayın. Tek görüntü doğrudan indirilir. Birden fazla görüntü ZIP olarak hazırlanır.

**Görsel → PDF** için JPG, PNG ve WebP dosyaları seçin. Her görsel ayrı sayfaya eklenir. Otomatik yön her görsel için ayrı belirlenir. Sabit yönde görsel döndürülmeden sayfaya sığdırılır. Orijinal boyut 96 piksel/inç kabul eder. Kenar boşluğu milimetre cinsindendir. Saydam alanlar beyaz olur. Görseller liste sırasıyla tek PDF'e yazılır.

İşlemler cihazda yapılır. Çok yüksek çözünürlükte veya uzun belgelerde bellek ihtiyacı artar. Tek görsel için 80 milyon piksel veya bir kenarda 30.000 piksel aşılırsa daha düşük çözünürlük seçin. Büyük işleri gerektiğinde sayfa aralıklarına bölün.

## v0.9.0 • PDF’ten Word ve Excel’e

Belgeyi açın ve düzenlemeleri onaylayın. Üstte Word / Excel düğmesini seçin. Sayfa kutusu başlangıçta tüm belgeyi kapsar. Örneğin 1-3, 5 girebilirsiniz. Önizle düğmesi ilk seçili sayfadan en fazla 80 satır gösterir. İndirme seçilen tüm sayfalara uygulanır.

- **Word (.docx)** metinleri düzenlenebilir paragraflara ve benzer sütun sayısındaki ardışık satırları tablolara aktarır. Gömülü görselleri ekleme seçeneği açıksa grafikler sayfadaki görünümleriyle resim olarak eklenir. Word’de düzen akışkandır. Yazı tipleri, sayfa sonları, başlıklar ve boşluklar PDF’ten farklı olabilir. Vektör çizimleri, grafik verileri ve form alanları birebir dönüştürülmez.
- **Excel (.xlsx)** her PDF sayfası için ayrı bir sekme açar. Aynı hizada bulunan metin parçalarını soldan sağa hücrelere yerleştirir. Sayı ve yüzde dönüşümü açıksa 72.81 gibi puanlar sayı, %68.5 gibi oranlar yüzde biçiminde kaydedilir. Öğrenci numaraları ve özel kodlar için bu seçeneği kapatabilirsiniz. PDF’teki formüller geri kazanılmaz. Grafiğin içindeki değerler ayrı bir veri tablosuna çevrilmez.
- **OCR** seçilebilir yazı bulunmayan sayfalarda çalışır. Karma içerikte resim içindeki metin otomatik olarak ayrıca taranmaz. Sütunları eksik satırlarda, birleştirilmiş hücrelerde, birden fazla sütuna bölünmüş yazılarda ve taramalarda hatalar olabilir. Özellikle not, sayı, yüzde ve öğrenci eşleşmelerini kontrol edin.

## Filigran ve numara

Sayfa aralığına uygulanacak işlemleri birlikte seçebilirsiniz. Yalnızca filigran kullanmak istiyorsanız sayfa numarası kutusunu kaldırın. Hazır metin, kendi metniniz veya PNG, JPG, WebP logo seçebilirsiniz. Açı, genişlik ve opaklık ayarlarını önizlemede kontrol edin. Yazı filigranının rengi değiştirilebilir. Üstbilgi, altbilgi ve numaralar mevcut içeriği kaldırmadan eklenir. Numara konumu üst veya alt kenarda sol, orta ya da sağ olabilir. Başlangıç değeri ilk seçili sayfaya atanır. Paydalı gösterimde son değer, seçimin son numarasıdır. Önizleme okları seçilen sayfalar arasında gezinir. Uygula tüm seçime tek adımda işler. Geri al ile kaldırabilirsiniz.

## PDF sıkıştırma

Sıkıştır düğmesinden bir yöntem seçin ve Boyutları karşılaştır düğmesine basın. Kayıpsız mod PDF nesnelerini ve akışlarını iyileştirir. Dengeli ve yüksek seçenekleri desteklenen RGB ve gri görüntüleri yalnızca küçülecekse JPEG olarak kodlar. Küçük yazılarda netlik azalabilir. Bazı dosyalar zaten iyi sıkıştırılmıştır. Çıktı küçülmezse indirme kapalı kalır. Sıkıştırılmış kopya ayrı indirilir. Düzenleyicideki açık belge değişmez.

Office dosyaları yerel olarak docx ve ExcelJS kullanılarak oluşturulur. Lisans metinleri licenses klasöründedir. Bu araçlar için de sunucuya belge gönderilmez.

## v0.10.0 • Excel verilerini PDF şablonuyla birleştirme

1. Dosya aç ile PDF şablonunu açın. Varsa bekleyen düzenlemeyi uygulayın ve üst menüden Veri birleştir seçin.
2. .xlsx dosyasını seçin. Çalışma sayfasını ve sütun adlarının bulunduğu başlık satırını belirleyin. Varsayılan başlık satırı 1'dir. Her alan için farklı bir başlık kullanın.
3. Sütun adını PDF üzerine sürükleyin veya önce sütuna sonra şablondaki yerine tıklayın. Tümünü ekle, o sayfaya henüz eklenmemiş alanları alt alta yerleştirir. Aynı alanı tekrar seçerek farklı konumlarda da kullanabilirsiniz.
4. Alanı sürükleyin. Sağ tutamaçla genişliği, panelden sol ve üst uzaklıkları milimetre cinsinden ayarlayın. Ortala düğmesi kutuyu sayfanın yatay ortasına getirip yazıyı kutu içinde ortalar. Yazı tipi, boyut, kalınlık, italik, renk ve hizalama her alan için ayrı saklanır.
5. Şablon oklarıyla sayfalar, kayıt oklarıyla Excel satırları arasında gezinin. Çerçeveleri gizle ile baskı görünümünü inceleyin. En uzun isimleri kontrol edin. Standart metin tek satıra sığacak şekilde küçülür. Aşırı uzun metinler için alanı genişletin.
6. Deneme PDF’i yalnızca seçilen kaydın tüm şablon sayfalarını indirir. Tek PDF oluştur filtreye uyan dolu kayıtları Excel sırasıyla art arda yazar. Örneğin 3 kayıt ve 2 sayfalık şablon ile çıktı 6 sayfadır. Çerçeveler ve boş alan ipuçları çıktıya yazılmaz.
7. Yerleşimi kaydet ile alan konumlarını ve biçimlerini JSON dosyasına indirin. Sonraki kullanımda önce şablonu ve Excel’i açın, sonra Yerleşim yükle düğmesine basın. Sayfa sayısı, boyutlar ve alan başlıkları eşleşmelidir. Başlıkları aynı kalan sütunların sırası değişebilir. Yerleşim dosyasında Excel satırları veya PDF yer almaz.

Başlıksız sütunlar ve başlıklı sütunların tümü boş olan satırlar atlanır. Sıfır değerleri korunur. Yalnızca yerleştirdiğiniz alanları boş olan kayıtlar için uygulama uyarı verir. Gizlenmiş ve filtrelenmiş satırlar da okunur. Yalnızca gereken kayıtları içeren bir çalışma sayfası kullanın.

Tarihler gün.ay.yıl biçiminde, sayılar Türkçe ondalık ayırıcıyla yazılır. Metin olarak saklanan numaralar ve 0000 gibi basit sıfır dolgulu sayılar desteklenir. Özel Excel biçimlerinin tamamı aktarılmaz. Formüller yeniden hesaplanmaz. Kaydedilmiş formül sonucu bulunmuyorsa Excel’de yeniden hesaplayıp kaydedin. Eski .xls dosyalarını önce .xlsx biçimine dönüştürün.

İşlem cihazınızda yapılır. Paylaşmadan önce çıktıdaki kayıtları kontrol edin.

## v0.11.0 • Fotoğraflı belgeler ve ayrı PDF çıktısı

Örneğin 12-A sınıfında puanı 85’ten yüksek öğrencilere belge hazırlamak için aşağıdaki adımları izleyin.

1. PDF şablonunu açıp Veri birleştir bölümünden Excel dosyasını yükleyin. Çalışma sayfası ve başlık satırını önce belirleyin. Veri kaynağı veya başlık satırı değiştiğinde filtreler ve fotoğraf seçimi sıfırlanır.
2. Kayıtları filtrele bölümünde Sınıf için Eşittir ve 12-A değerini seçip Koşul ekle düğmesine basın. Ardından Puan için Büyüktür ve 85 koşulunu ekleyin. Tüm koşullar birlikte uygulanır. Sayısal karşılaştırmalarda binlik ayırıcı kullanmayın. Kayıt sayısını kontrol edin. Bir koşula tıklayarak onu kaldırabilir veya Temizle ile tüm satırlara dönebilirsiniz.
3. Fotoğraflar ve özel yazı tipi bölümünden JPG, PNG veya WebP dosyalarını birlikte seçin. No sütununu şablona yerleştirip Alan türü listesinden Fotoğraf seçin. 0007 veya 0007.jpg değeri 0007.jpg ile eşleşir. Baştaki sıfırları koruyun. Görsel kırpılmadan ortalanır. Yeni fotoğraf seçimi öncekilerin yerini alır. Aynı kök ada sahip dosyaları ayırın. Eksik fotoğrafları boş bırak seçeneği kapalıysa bir fotoğraf eksik olduğunda üretim durur.
4. Aynı sütunu tekrar yerleştirerek QR kod veya Code 128 barkod seçin. QR kod Türkçe metin taşıyabilir. Code 128 için en fazla 100 yazdırılabilir ASCII karakteri kullanın. Kodun içeriği onu okutan herkese görünür. Baskı boyutunda deneyin.
5. Uzun açıklamalarda Çok satırlı metin seçip genişliği ve yüksekliği ayarlayın. Hücre içindeki satır sonları korunur. Metin gerekirse küçülür. Alan yetersizse kutuyu büyütün.
6. Özel yazı tipi için metin alanını seçip TTF veya OTF dosyası yükleyin. Diğer alanlarda aynı dosyayı yazı tipi listesinden seçebilirsiniz. Özel fontlarda kalın veya italik biçim için ilgili font dosyasını yükleyin. Türkçe harfleri ve el yazısı fontlarında harflerin birleşimini deneme PDF’inde kontrol edin.
7. Deneme PDF’i ile tek kaydı doğrulayın. Dosya adı listesinden Ad Soyad, No veya satır numarasını seçip Ayrı PDF’ler · ZIP düğmesine basın. Her kayıt için şablonun tüm sayfaları tek bir PDF olur. Boş adlarda Excel satır numarası kullanılır. Yinelenen adlara (2), (3) eklenir. Toplu baskı için Tek PDF oluştur seçeneğini kullanın.

Yerleşim dosyası alan türlerini, ölçülerini ve yazı tipi adlarını saklar. Fotoğraflar, font dosyaları, filtreler ve çıktı adı seçimi kaydedilmez. Yeni oturumda özel yazı tiplerini yerleşimden önce aynı dosya adıyla yükleyin. Fotoğrafları yeniden seçin ve filtreleri tekrar uygulayın. Büyük fotoğraf listeleri ve ZIP çıktıları tarayıcı belleğini doldurabilir. Gerekirse sınıf sınıf çalışın.

## v0.12.0 • Yerleşim araçları ve ön kontrol

1. Şablon üzerinde ilk alana tıklayın. Ctrl veya Shift basılıyken başka alanlara tıklayarak seçime ekleyin veya seçimden çıkarın. Hepsini seç yalnızca açık şablon sayfasında çalışır.
2. Hizala / Dağıt listesinden kenar veya merkez seçin. Hizalama, seçili kilitsiz alanların kapladığı bölgeye göre yapılır. En az üç kilitsiz alan seçerseniz yatay veya dikey boşlukları eşitleyebilirsiniz. Yeterli alan yoksa dıştaki iki kutuyu uzaklaştırın.
3. Cetvel seçeneğini açın. Üst cetvele tıklayarak dikey, sol cetvele tıklayarak yatay kılavuz ekleyin. Cetvelde aynı noktaya yeniden tıklarsanız kılavuz kalkar. Sürüklerken kutunun kenarı veya merkezi yakındaki çizgiye tutunur. Alt tuşuyla bu özelliği geçici olarak kapatabilirsiniz. Çizgiler PDF'e basılmaz.
4. Kilitle seçili alanları taşıma, biçim değişikliği, hizalama ve sayfa temizleme işlemlerinden korur. Kilidi açmak için kilitli alanları seçip Kilidi aç düğmesine basın. Yerleşim dosyası kilitleri ve sayfa kılavuzlarını da saklar. Önceki sürümün JSON dosyaları desteklenir.
5. Kopyala ve Yapıştır ile alanları başka şablon sayfasına aktarabilir, Çoğalt ile aynı sayfada yeni bir kopya oluşturabilirsiniz. Kopyalar kilitsizdir. Sayfa kenarında üst üste gelebilirler. Kopyalama panosu veri birleştirme ekranına özeldir.
6. Geri al ve Yinele son 50 yerleşim işlemini kapsar. Excel, filtre, fotoğraf ve font yüklemeleri bu geçmişe dahil değildir. Veri kaynağı, çalışma sayfası veya başlık satırı değiştiğinde geçmiş temizlenir. Metin veya sayı girişi dışında Ctrl+Z, Ctrl+Y, Ctrl+C, Ctrl+V ve Ctrl+D kısayollarını kullanabilirsiniz.
7. Ön kontrol filtreye uyan kayıtları inceler. Hata veya uyarı satırına tıklayarak ilgili kaydı ve alanı açın. Eksik sütun, zorunlu fotoğraf, desteklenmeyen karakter veya sığmayan metin gibi hatalar toplu üretimi durdurur. Boş hücreler ve 6 puntodan küçük metinler uyarı olarak gösterilir. Liste her türden en fazla 100 bulgu gösterir. Tek PDF ve ZIP üretiminden önce kontrol otomatik çalışır. Uyarılar tek başına çıktıyı engellemez.

Ön kontrol alanların görsel olarak üst üste gelip gelmediğini veya basılı kodların okunabilirliğini ölçmez. Toplu baskıdan önce Deneme PDF’i ile gerçek boyutta kontrol edin.
