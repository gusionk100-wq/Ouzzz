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
};

// The head close-ups (the 5 expressions) are busts for close shots, not poses of the standing figure: show them on their
// own card. `only` limits the poses loaded (faster stills).
export async function form(scene, who, name, { only } = {}) {
  const F = KADRO[who][name], base = `/stories/arkhain-seri/kadro/${who}/${name}/`;
  const parts = only ? F.parts.filter(p => p === 'on' || only.includes(p)) : F.parts;   // 'on' sets the scale
  const poses = Object.fromEntries(parts.map(p => [p, base + p + '.png']));
  return new Kagit(scene, poses, { height: F.height, ref: 'on', aura: F.aura }).load();
}
