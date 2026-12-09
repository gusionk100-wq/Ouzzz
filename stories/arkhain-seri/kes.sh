#!/bin/sh
# Cut every sheet of the series into its parts (3 views, 5 expression heads, 5 poses). Run from the repo root:
#   sh stories/arkhain-seri/kes.sh
# Output: stories/arkhain-seri/kadro/<character>/<form>/<part>.png   (the part names follow the sheet's captions)
R=referans/arkhain; O=stories/arkhain-seri/kadro/arkhain; K="python3 tools/sayfa_kes.py"
V=on,yan,arka
$K $R/0_insan.jpg         insan $O/insan $V,dogal,endiseli,sasirmis,yorgun,kararli,avlanma,yolculuk,dinlenme,odun_tasima,bag_darius
$K $R/1_ilk_kabuk.jpg     zirh  $O/s1    $V,kontrolsuz_ofke,ilk_uyanis,savas_odagi,yorgunluk,koruma,uyanis_ani,vahsi_hucum,darbe,savunma,kukreme
$K $R/2_kizil_alevler.jpg zirh  $O/s2    $V,ofke,kin_odak,alev_patlamasi,savas_yorgunlugu,kararli_tehdit,alevin_uyanisi,alevli_hucum,alevli_darbe,yikici_ofke,savas_durusu
$K $R/3_guclu_zirh.jpg    zirh  $O/s3    $V,sogukkanli,ofke_kukreme,enerji_akisi,darbe_dayaniklilik,savasci_iradesi,agir_savunma,yikici_adim,agir_darbe,koruma_siper,savasa_hazirlik
$K $R/4_avci.jpg          zirh  $O/s4    $V,avci_gorusu,takip,yirtici_kukreme,hizli_reaksiyon,soguk_avci,avci_durusu,golge_hizlanmasi,havadan_atilim,sessiz_ilerleyis,savasta_akicilik
$K $R/5_khaelor.jpg       zirh  $O/s5    $V,kadim_sukunet,ofke_kukreme,cekirdek_parlamasi,acili_butunlesme,koruyucu_irade,kadim_guc,heybetli_ilerleme,alev_supurmesi,koruyucu_siper,nihai_durus
$K $R/6_kaos.jpg          kanat $O/s6    $V,kontrolsuz_kukreme,kizil_ofke,cekirdek_patlamasi,vahsi_avci,kadim_yikim,kaosun_patlamasi,vahsi_atilim,yikici_parcalama,alevli_siper,nihai_durus
