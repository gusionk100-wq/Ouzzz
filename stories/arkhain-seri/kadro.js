// kadro.js — the series' cast, shared by every part: which drawings each form has, how tall it stands, and its aura.
// The drawings are the user's own sheets cut by kes.sh; nothing is redrawn. A part loads a form with
//   const a = await form(scene, 'arkhain', 's2');  a.pose('alevli_hucum'); a.place(x, 0, z, cam, { t });
// Arkhain grows with every level and the old form is never used again.
//   insan 1.72 m · s1-s3 read a little less human than they are drawn (user: "low" for s1, "medium" for s2 and s3):
//   broader, taller, thin dark smoke, embers and a red glow behind the chest · s4 as drawn · s5 and s6 untouched.
//   Heights grow with the level (s6 is measured over its wings).
import { Kagit } from '/engine/src/kagit.js';

const VIEWS = ['on', 'yan', 'arka'];
export const KADRO = {
  arkhain: {
    insan: { height: 1.72, parts: [...VIEWS, 'dogal', 'endiseli', 'sasirmis', 'yorgun', 'kararli', 'avlanma', 'yolculuk', 'dinlenme', 'odun_tasima', 'bag_darius'] },
    s1: { height: 2.0, aura: { bulk: 1.06, smoke: .45 },
      parts: [...VIEWS, 'kontrolsuz_ofke', 'ilk_uyanis', 'savas_odagi', 'yorgunluk', 'koruma', 'uyanis_ani', 'vahsi_hucum', 'darbe', 'savunma', 'kukreme'] },
    s2: { height: 2.12, aura: { bulk: 1.1, smoke: .6, embers: .7, halo: .28 },
      parts: [...VIEWS, 'ofke', 'kin_odak', 'alev_patlamasi', 'savas_yorgunlugu', 'kararli_tehdit', 'alevin_uyanisi', 'alevli_hucum', 'alevli_darbe', 'yikici_ofke', 'savas_durusu'] },
    s3: { height: 2.2, aura: { bulk: 1.12, smoke: .7, embers: .85, halo: .34 },
      parts: [...VIEWS, 'sogukkanli', 'ofke_kukreme', 'enerji_akisi', 'darbe_dayaniklilik', 'savasci_iradesi', 'agir_savunma', 'yikici_adim', 'agir_darbe', 'koruma_siper', 'savasa_hazirlik'] },
    s4: { height: 2.28, parts: [...VIEWS, 'avci_gorusu', 'takip', 'yirtici_kukreme', 'hizli_reaksiyon', 'soguk_avci', 'avci_durusu', 'golge_hizlanmasi', 'havadan_atilim', 'sessiz_ilerleyis', 'savasta_akicilik'] },
    s5: { height: 2.42, parts: [...VIEWS, 'kadim_sukunet', 'ofke_kukreme', 'cekirdek_parlamasi', 'acili_butunlesme', 'koruyucu_irade', 'kadim_guc', 'heybetli_ilerleme', 'alev_supurmesi', 'koruyucu_siper', 'nihai_durus'] },
    s6: { height: 2.75, parts: [...VIEWS, 'kontrolsuz_kukreme', 'kizil_ofke', 'cekirdek_patlamasi', 'vahsi_avci', 'kadim_yikim', 'kaosun_patlamasi', 'vahsi_atilim', 'yikici_parcalama', 'alevli_siper', 'nihai_durus'] },
  },
  // the rest of the cast, cut by evren_kes.py; one form each ('temel'). Heights are of the 'on' drawing (a long beast
  // stands lower than it is long); bas* parts are busts for close shots.
  nyra: { temel: { height: 1.62, parts: ['on', 'arka', 'bas_dikkatli', 'bas_endiseli', 'bas_kararli', 'bas_merakli', 'bas_yorgun', 'harita_inceleme', 'iz_surme', 'okculuk', 'sessiz_ilerleme', 'yan', 'yolculuk'] } },   // iz süren okçu kız, yol arkadaşı
  darius: { temel: { height: 1.66, parts: ['on', 'arka', 'ates_basinda', 'bas_bilge', 'bas_endiseli', 'bas_gulumseyen', 'bas_sefkatli', 'bas_yorgun', 'bastonla_yuruyus', 'dinlenme', 'ogut_veren', 'veda', 'yan'] } },   // yaşlı bilge, Arkhain'in bağı
  veyron: { temel: { height: 1.85, parts: ['on', 'acimasiz_karar', 'arka', 'bas_acimasiz', 'bas_kucumseyen', 'bas_manipulatif', 'bas_otoriter', 'bas_sogukkanli', 'kilic_cekme', 'lider_hitap', 'meydan_okuma', 'yalanci_dost', 'yan'] } },   // zırhlı soylu, manipülatif lider
  elira: { temel: { height: 1.65, parts: ['on', 'kucuk', 'sifa'] } },   // şifacı
  lyra: { temel: { height: 1.66, parts: ['on', 'kucuk', 'poz'] } },   // çift kılıçlı savaşçı kız
  kael: { temel: { height: 1.8, parts: ['on', 'kucuk', 'poz'] } },   // zırhlı kılıç ustası
  draven: { temel: { height: 1.83, parts: ['on', 'kucuk', 'poz'] } },   // pelerinli kara kılıççı
  silas: { temel: { height: 1.58, parts: ['on', 'kosu', 'kucuk'] } },   // genç, koşucu
  malrik: { temel: { height: 1.75, parts: ['on', 'bas', 'ikili_a', 'ikili_b', 'kucuk', 'on_b', 'poz', 'poz_b'] } },   // kızıl saçlı savaşçı
  theron: { temel: { height: 1.88, parts: ['on', 'balta', 'bas', 'diz_cokme'] } },   // sakallı baltacı
  orven: { temel: { height: 1.72, parts: ['on', 'bas', 'gosterme', 'okuma'] } },   // yaşlı bilge/okuyucu
  riven: { temel: { height: 1.7, parts: ['on', 'bas', 'kosu', 'kosu_b'] } },   // çift kılıçlı, hızlı ve çevik
  dorian: { temel: { height: 1.78, parts: ['on', 'bas', 'kalkan', 'poz'] } },   // kalkanlı şövalye
  mira: { temel: { height: 1.65, parts: ['on', 'bas', 'diz_cokme', 'okculuk'] } },   // kızıl örgülü okçu
  garrick: { temel: { height: 1.85, parts: ['on', 'bas', 'poz'] } },   // çekiçli zırhlı
  selene: { temel: { height: 1.68, parts: ['on', 'bas', 'poz'] } },   // mor saçlı büyücü
  aldric: { temel: { height: 1.8, parts: ['on', 'bas', 'mizrak'] } },   // mızraklı zırhlı (dördüncü nesil)
  fenris: { temel: { height: 1.82, parts: ['on', 'kucuk', 'poz'] } },   // gri saçlı pelerinli kılıççı
  seraphine: { temel: { height: 1.7, parts: ['on', 'kucuk', 'kucuk_b', 'on_b', 'parsomen', 'parsomen_b'] } },   // beyaz cübbeli rahibe, parşömen
  goblin: { temel: { height: 1.3, parts: ['on', 'yan', 'arka', 'bas', 'saldiri'] } },   // yaratık
  hollowed: { temel: { height: 1.8, parts: ['on', 'yan', 'arka', 'bas', 'saldiri'] } },   // yaratık: boş ceset
  mimik: { temel: { height: 1.0, parts: ['on', 'yan', 'sandik', 'yakalama'] } },   // yaratık: sandık taklitçi
  troll: { temel: { height: 3.4, parts: ['on', 'yan', 'arka', 'bas', 'kulup_darbesi'] } },   // yaratık
  dev: { temel: { height: 6.0, parts: ['on', 'yan', 'arka', 'bas', 'yer_sarsintisi'] } },   // yaratık
  tasdogan: { temel: { height: 4.0, parts: ['on', 'yan', 'arka', 'bas', 'kaya_darbesi'] } },   // yaratık: taş doğan
  drake: { temel: { height: 1.9, parts: ['on', 'yan', 'arka', 'bas', 'hizli_takip'] } },   // yaratık: kanatsız ejder, ~5 m boy
  wyvern: { temel: { height: 4.4, parts: ['on', 'yan', 'arka', 'bas', 'havadan_saldiri'] } },   // yaratık: ~8 m kanat
  umbral: { temel: { height: 2.2, parts: ['on', 'yan', 'arka', 'bas', 'golge_pusu'] } },   // yaratık: gölge
  behemoth: { temel: { height: 5.5, parts: ['on', 'yan', 'arka', 'bas', 'deprem'] } },   // yaratık: ~13 m boy
  ravok: { temel: { height: 5.0, parts: ['on', 'agir_hucum', 'arka', 'bas_kadim_sukunet', 'bas_kukreme', 'bas_odaklanma', 'bas_sessiz_ofke', 'bas_yorgun', 'ilkel_kukreme', 'kadim_durus', 'tas_siper', 'tas_yumruk', 'yan'] } },   // boss, bölüm 3: taş derili behemoth
  gormak: { temel: { height: 2.6, parts: ['on', 'arka', 'bas_emir_veren', 'bas_kibirli', 'bas_kurnaz', 'bas_ofkeli_gurleme', 'bas_yorgun', 'cekic_darbesi', 'ordu_cagrisi', 'savunma', 'vahsi_hucum', 'yan', 'zafer_kukremesi'] } },   // boss, bölüm 4: goblin kralı
  ignar: { temel: { height: 9.0, parts: ['on', 'alev_puskurtme', 'arka', 'bas_alev_koru', 'bas_emir_kukreme', 'bas_kadim_sukunet', 'bas_ofkeli_gurleme', 'bas_yorgun', 'kanat_darbesi', 'kuyruk_darbesi', 'nihai_kukreme', 'pence_darbesi', 'yan'] } },   // boss, bölüm 7: kadim alev ejderhası
  malgrath: { temel: { height: 2.7, parts: ['on', 'arka', 'bas_golge_uyanisi', 'bas_kadim_sukunet', 'bas_kara_emir', 'bas_ofkeli_gurleme', 'bas_yorgun', 'golge_kavrama', 'golge_patlamasi', 'golge_pencesi', 'kopya_savunma', 'nihai_karanlik', 'yan'] } },   // boss, bölüm 8: gölge tiranı
  chronyx: { temel: { height: 2.6, parts: ['on', 'arka', 'bas_kadim_sukunet', 'bas_kronos_emri', 'bas_yorgun', 'bas_zaman_catlagi', 'bas_zaman_ofkesi', 'isinlanma', 'krono_darbe', 'nihai_tuketim', 'yan', 'zaman_kalkani', 'zaman_yavaslatma'] } },   // boss, bölüm 10: zaman yiyici
  seraphon: { temel: { height: 3.0, parts: ['on', 'arka', 'bas_isigin_ofkesi', 'bas_kadim_sukunet', 'bas_kara_emir', 'bas_kayip_kutsal_guc', 'bas_yorgun', 'isik_mizragi', 'isik_patlamasi', 'kanatli_hucum', 'kutsal_kalkan', 'nihai_dusus', 'yan'] } },   // boss, bölüm 13: düşmüş melek
};

// The head close-ups (the 5 expressions) are busts for close shots, not poses of the standing figure: show them on their
// own card. `only` limits the poses loaded (faster stills).
export async function form(scene, who, name, { only } = {}) {
  const F = KADRO[who][name], base = `/stories/arkhain-seri/kadro/${who}/${name}/`;
  const parts = only ? F.parts.filter(p => p === 'on' || only.includes(p)) : F.parts;   // 'on' sets the scale
  const poses = Object.fromEntries(parts.map(p => [p, base + p + '.png']));
  return new Kagit(scene, poses, { height: F.height, ref: 'on', aura: F.aura }).load();
}
