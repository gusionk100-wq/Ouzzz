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
    'yaratik_01_03.jpg': {1: ('goblin', 'on'), 2: ('goblin', 'yan'), 3: ('goblin', 'bas'), 4: ('goblin', 'saldiri'),
                          5: ('hollowed', 'on'), 6: ('hollowed', 'yan'), 7: ('hollowed', 'bas'), 8: ('hollowed', 'saldiri'),
                          9: ('mimik', 'sandik'), 10: ('mimik', 'on'), 11: ('mimik', 'yan'), 12: ('mimik', 'yakalama')},
    'yaratik_04_06.jpg': {1: ('troll', 'on'), 2: ('troll', 'yan'), 3: ('troll', 'bas'), 4: ('troll', 'kulup_darbesi'),
                          5: ('dev', 'on'), 6: ('dev', 'yan'), 7: ('dev', 'bas'), 8: ('dev', 'yer_sarsintisi'),
                          9: ('tasdogan', 'on'), 10: ('tasdogan', 'yan'), 11: ('tasdogan', 'bas'), 12: ('tasdogan', 'kaya_darbesi')},
    'yaratik_07_10.jpg': {1: ('drake', 'on'), 2: ('drake', 'bas'), 3: ('drake', 'hizli_takip'),
                          4: ('wyvern', 'on'), 5: ('wyvern', 'bas'), 6: ('wyvern', 'havadan_saldiri'),
                          7: ('umbral', 'on'), 8: ('umbral', 'bas'), 9: ('umbral', 'golge_pusu'),
                          10: ('behemoth', 'on'), 11: ('behemoth', 'bas'), 12: ('behemoth', 'deprem')},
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
    ('karakter_17_21.jpg', (50, 310, 540, 1040), ('garrick', 'on'), ['--erase=420,440,545,574', '--erase=392,780,610,1040']),
    ('karakter_11_16.jpg', (25, 1360, 440, 2095), ('riven', 'on'), ['--erase=372,1655,560,1852', '--erase=340,1500,480,1656']),
    ('karakter_11_16.jpg', (340, 1662, 562, 1858), ('riven', 'kosu'), ['--erase=330,1770,372,1870']),
    ('karakter_17_21.jpg', (1125, 285, 1470, 1040), ('aldric', 'on'), ['--erase=1440,770,1700,1040']),
    ('karakter_17_21.jpg', (1440, 770, 1690, 1022), ('aldric', 'mizrak'), []),
]


# dark skin, no paper-coloured parts: every closed paper gap (under a belly, between arm and body) is cleared.
# Not for grey stone or pale armour (Ravok, Taşdoğan, Behemoth, Seraphon): their own colour would go with the gaps.
MONSTER = {'gormak', 'ignar', 'malgrath', 'chronyx', 'drake', 'wyvern', 'umbral', 'troll', 'goblin', 'mimik'}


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
        shutil.copy(f'{d}{"p" if who in MONSTER else ""}/{i:02d}.png', dest(who, n))
for sheet, box, (who, n), extra in HAND:
    if only and who not in only: continue
    subprocess.run([sys.executable, 'tools/kes.py', f'{R}/{sheet}', *map(str, box), dest(who, n), *extra], check=True)
shutil.rmtree(tmp)
