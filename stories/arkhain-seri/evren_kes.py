# evren_kes.py - cut the rest of the cast (referans/arkhain-evreni) into stories/arkhain-seri/kadro/<who>/temel/<part>.png
#   python3 stories/arkhain-seri/evren_kes.py          (from the repo root; Arkhain himself is cut by kes.sh)
# Every sheet goes through tools/oto_kes.py, which numbers the drawings in reading order; the tables below name the
# numbers (read off each sheet's _harita.jpg). Two figures that touch a neighbour are cut by hand with tools/kes.py.
import os, shutil, subprocess, sys, tempfile

R, O = 'referans/arkhain-evreni', 'stories/arkhain-seri/kadro'
V = ['on', 'yan', 'arka']

# the 13-part grid (3 views, 5 heads, 5 poses); heads are named bas_<expression>
GRID = {
    '22_ravok.png': ('ravok', ['sessiz_ofke', 'kukreme', 'odaklanma', 'yorgun', 'kadim_sukunet'],
                     ['tas_yumruk', 'ilkel_kukreme', 'tas_siper', 'agir_hucum', 'kadim_durus']),
    '23_gormak.png': ('gormak', ['kibirli', 'ofkeli_gurleme', 'kurnaz', 'yorgun', 'emir_veren'],
                      ['cekic_darbesi', 'ordu_cagrisi', 'savunma', 'vahsi_hucum', 'zafer_kukremesi']),
    '24_ignar.jpg': ('ignar', ['kadim_sukunet', 'ofkeli_gurleme', 'alev_koru', 'yorgun', 'emir_kukreme'],
                     ['alev_puskurtme', 'kanat_darbesi', 'pence_darbesi', 'kuyruk_darbesi', 'nihai_kukreme']),
    '25_malgrath.jpg': ('malgrath', ['kadim_sukunet', 'ofkeli_gurleme', 'golge_uyanisi', 'yorgun', 'kara_emir'],
                        ['golge_patlamasi', 'golge_pencesi', 'kopya_savunma', 'golge_kavrama', 'nihai_karanlik']),
    '26_chronyx.jpg': ('chronyx', ['kadim_sukunet', 'zaman_catlagi', 'zaman_ofkesi', 'yorgun', 'kronos_emri'],
                       ['zaman_yavaslatma', 'krono_darbe', 'isinlanma', 'zaman_kalkani', 'nihai_tuketim']),
    '27_seraphon.jpg': ('seraphon', ['kadim_sukunet', 'isigin_ofkesi', 'kayip_kutsal_guc', 'yorgun', 'kara_emir'],
                        ['isik_mizragi', 'kanatli_hucum', 'kutsal_kalkan', 'isik_patlamasi', 'nihai_dusus']),
    'nyra.jpg': ('nyra', ['merakli', 'dikkatli', 'endiseli', 'kararli', 'yorgun'],
                 ['harita_inceleme', 'iz_surme', 'okculuk', 'sessiz_ilerleme', 'yolculuk']),
    'darius.jpg': ('darius', ['sefkatli', 'bilge', 'endiseli', 'yorgun', 'gulumseyen'],
                   ['bastonla_yuruyus', 'ogut_veren', 'dinlenme', 'ates_basinda', 'veda']),
    'veyron.jpg': ('veyron', ['sogukkanli', 'manipulatif', 'otoriter', 'kucumseyen', 'acimasiz'],
                   ['lider_hitap', 'yalanci_dost', 'kilic_cekme', 'acimasiz_karar', 'meydan_okuma']),
}

# group and creature sheets: number -> (who, part). 'on' is the main standing figure (it sets the scale).
FREE = {
    # the first creature sheets: only the side views of goblin and hollowed are still used (the _b sheets have no side)
    'yaratik_01_03.jpg': {2: ('goblin', 'yan'), 6: ('hollowed', 'yan')},
    # the _b sheets (sent again with back views) replace the rest
    'yaratik_01_03_b.jpg': {1: ('goblin', 'on'), 2: ('goblin', 'arka'), 3: ('goblin', 'bas'), 4: ('goblin', 'saldiri'),
                            5: ('hollowed', 'on'), 6: ('hollowed', 'arka'), 7: ('hollowed', 'bas'), 8: ('hollowed', 'saldiri'),
                            9: ('mimik', 'sandik'), 10: ('mimik', 'on'), 11: ('mimik', 'yan'), 12: ('mimik', 'yakalama')},
    'yaratik_04_06_b.jpg': {1: ('troll', 'on'), 2: ('troll', 'arka'), 3: ('troll', 'yan'), 4: ('troll', 'bas'), 5: ('troll', 'kulup_darbesi'),
                            6: ('dev', 'on'), 7: ('dev', 'arka'), 8: ('dev', 'yan'), 9: ('dev', 'bas'), 10: ('dev', 'yer_sarsintisi'),
                            12: ('tasdogan', 'yan'), 13: ('tasdogan', 'bas'), 14: ('tasdogan', 'kaya_darbesi')},
    'yaratik_07_10_b.jpg': {1: ('drake', 'yan'), 2: ('drake', 'on'), 3: ('drake', 'arka'), 4: ('drake', 'bas'), 5: ('drake', 'hizli_takip'),
                            6: ('wyvern', 'yan'), 7: ('wyvern', 'on'), 8: ('wyvern', 'arka'), 9: ('wyvern', 'bas'), 10: ('wyvern', 'havadan_saldiri'),
                            11: ('umbral', 'yan'), 12: ('umbral', 'on'), 13: ('umbral', 'arka'), 14: ('umbral', 'bas'), 15: ('umbral', 'golge_pusu'),
                            16: ('behemoth', 'yan'), 17: ('behemoth', 'on'), 18: ('behemoth', 'arka'), 19: ('behemoth', 'bas'), 20: ('behemoth', 'deprem')},
    'karakter_06_11.jpg': {1: ('elira', 'on'), 2: ('elira', 'kucuk'), 7: ('elira', 'sifa'),
                           3: ('lyra', 'on'), 4: ('lyra', 'kucuk'), 8: ('lyra', 'poz'),
                           5: ('kael', 'on'), 6: ('kael', 'kucuk'), 9: ('kael', 'poz'),
                           10: ('draven', 'on'), 11: ('draven', 'kucuk'), 16: ('draven', 'poz'),
                           12: ('silas', 'on'), 13: ('silas', 'kucuk'), 17: ('silas', 'kosu'),
                           14: ('malrik', 'on'), 15: ('malrik', 'kucuk'), 18: ('malrik', 'poz')},
    'karakter_11_16.jpg': {1: ('malrik', 'bas'), 4: ('malrik', 'on_b'), 5: ('malrik', 'poz_b'),
                           10: ('malrik', 'ikili_a'), 11: ('malrik', 'ikili_b'),
                           2: ('theron', 'bas'), 6: ('theron', 'on'), 7: ('theron', 'balta'), 12: ('theron', 'diz_cokme'),
                           3: ('orven', 'bas'), 8: ('orven', 'on'), 9: ('orven', 'okuma'), 13: ('orven', 'gosterme'),
                           14: ('riven', 'bas'), 22: ('riven', 'kosu_b'),
                           15: ('dorian', 'bas'), 18: ('dorian', 'on'), 19: ('dorian', 'kalkan'), 23: ('dorian', 'poz'),
                           16: ('mira', 'bas'), 20: ('mira', 'on'), 21: ('mira', 'diz_cokme'), 24: ('mira', 'okculuk')},
    'karakter_17_21.jpg': {2: ('garrick', 'bas'), 7: ('garrick', 'poz'),
                           3: ('selene', 'on'), 4: ('selene', 'bas'), 8: ('selene', 'poz'),
                           6: ('aldric', 'bas'),
                           9: ('fenris', 'on'), 10: ('fenris', 'kucuk'), 15: ('fenris', 'poz'),
                           11: ('seraphine', 'on'), 12: ('seraphine', 'kucuk'), 16: ('seraphine', 'parsomen'),
                           13: ('seraphine', 'on_b'), 14: ('seraphine', 'kucuk_b'), 17: ('seraphine', 'parsomen_b')},
}

# by hand: (sheet, box, out, extra args) - figures that the finder merged with a neighbour
HAND = [
    ('yaratik_04_06_b.jpg', (150, 1770, 588, 2182), ('tasdogan', 'on'), ['--erase=588,1820,820,2160']),
    ('yaratik_04_06_b.jpg', (586, 1835, 808, 2147), ('tasdogan', 'arka'), ['--erase=560,1835,590,2147']),
    ('karakter_17_21.jpg', (50, 310, 540, 1040), ('garrick', 'on'), ['--erase=420,440,545,574', '--erase=392,780,610,1040']),
    ('karakter_11_16.jpg', (25, 1360, 440, 2095), ('riven', 'on'), ['--erase=372,1655,560,1852', '--erase=340,1500,480,1656']),
    ('karakter_11_16.jpg', (340, 1662, 562, 1858), ('riven', 'kosu'), ['--erase=330,1770,372,1870']),
    ('karakter_17_21.jpg', (1125, 285, 1470, 1040), ('aldric', 'on'), ['--erase=1440,770,1700,1040']),
    ('karakter_17_21.jpg', (1440, 770, 1690, 1022), ('aldric', 'mizrak'), []),
]


# dark skin, no paper-coloured parts: every closed paper gap (under a belly, between arm and body) is cleared.
# Not for grey stone or pale armour (Ravok, Taşdoğan, Behemoth, Seraphon): their own colour would go with the gaps.
MONSTER = {'gormak', 'ignar', 'malgrath', 'chronyx', 'drake', 'wyvern', 'umbral', 'goblin', 'mimik', 'dev'}


def tidy(path):
    # caption letters left under a pose: small separate pieces that lie wholly in the bottom fifth
    import cv2, numpy as np
    im = cv2.imread(path, cv2.IMREAD_UNCHANGED); a = im[..., 3]; H = a.shape[0]
    n, lab, st, _ = cv2.connectedComponentsWithStats((a > 8).astype(np.uint8), connectivity=8)
    if n < 3: return
    big = st[1:, cv2.CC_STAT_AREA].max()
    for k in range(1, n):
        if st[k, cv2.CC_STAT_AREA] < big * .03 and st[k, cv2.CC_STAT_TOP] > H * .8: a[lab == k] = 0
    ys, xs = np.nonzero(a > 8); im[..., 3] = a
    cv2.imwrite(path, im[max(0, ys.min() - 6):ys.max() + 6, max(0, xs.min() - 6):xs.max() + 6])


def dest(who, part):
    d = f'{O}/{who}/temel'
    os.makedirs(d, exist_ok=True)
    return f'{d}/{part}.png'


tmp = tempfile.mkdtemp()
only = sys.argv[1:]
for sheet, (who, heads, poses) in GRID.items():
    if only and who not in only: continue
    d = f'{tmp}/{who}'
    subprocess.run([sys.executable, 'tools/oto_kes.py', f'{R}/{sheet}', d, *(['--pockets'] if who in MONSTER else [])], check=True)
    names = V + ['bas_' + h for h in heads] + poses
    for i, n in enumerate(names, 1):
        shutil.copy(f'{d}/{i:02d}.png', dest(who, n))
for sheet, table in FREE.items():
    if only and not any(w in only for w, _ in table.values()): continue
    d = f'{tmp}/{sheet}'
    subprocess.run([sys.executable, 'tools/oto_kes.py', f'{R}/{sheet}', d], check=True)
    if any(w in MONSTER for w, _ in table.values()):
        subprocess.run([sys.executable, 'tools/oto_kes.py', f'{R}/{sheet}', d + 'p', '--pockets'], check=True)
    for i, (who, n) in table.items():
        shutil.copy(f'{d}{"p" if who in MONSTER else ""}/{i:02d}.png', dest(who, n)); tidy(dest(who, n))
for sheet, box, (who, n), extra in HAND:
    if only and who not in only: continue
    subprocess.run([sys.executable, 'tools/kes.py', f'{R}/{sheet}', *map(str, box), dest(who, n), *extra], check=True)
shutil.rmtree(tmp)
