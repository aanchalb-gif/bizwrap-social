"""Build data/top-500.json: the shortlist of ~500 gift-worthy products for Instagram posts.

There is no sales data, so "top" means: well-known brand, a recognisable gift-worthy model, a usable photo,
one entry per model (colour variants merged), and a balanced spread across categories (quotas below).
Sources: src/catalog.json (bizwrapindia.com) + data/products-extended.json (owner's synced full range).
Run:  python3 tools/build_top500.py
"""
import json, re, math, collections, os
WF = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
EXT = json.load(open(f'{WF}/data/products-extended.json'))['products']
BW = json.load(open(f'{WF}/data/catalog.json'))

PREMIUM = {'marshall','bose','sennheiser','sony','samsung','lg','philips','titan','la opala','borosil','prestige','ifb','bosch',
           'havells','preethi','welspun','safari','daikin','apple','nothing','fastrack','luminarc','larah','dailyobjects','skybags','vip','crompton'}
STRONG = {'boat','noise','fire-boltt','mivi','portronics','bajaj','usha','whirlpool','haier','cello','kraft','sujata',
          'oppo','realme','motorola','poco','lenovo','saregama','carvaan','amazon','qubo','symphony','sunflame','belkin','boult',
          'swiss military','toshiba','voltas','godrej','panasonic','xiaomi','tcl','hisense','oneplus','blue star','carrier',
          'eureka forbes','wonderchef','vaku','vaku luxos','lifelong','bonjour','hydra','intex','skyline','sonodyne','boya'}
SKIP_BRANDS = {'wiwu'}  # WiWU on hold (owner, 24 Nov 2026)

# group -> (quota, regex on "cat | subcat | name")
GROUPS = [   # (group, quota, name/full-text regex, category regex that must match "cat | subcat")
 ('Earbuds',            30, r'\bTWS\b|earbud|airdopes|buds', r'audio|tws|earphone|wearables & acc'),
 ('Headphones',         28, r'headphone|over[- ]ear|on[- ]ear|neckband|rockerz', r'audio|headphone|wireless hp|wireless ep'),
 ('Speakers',           35, r'speaker|boombox|stone \d', r'audio|speaker'),
 ('Soundbars & home theatre', 22, r'sound ?bar|home theat', r'audio|sound bar|soundbar'),
 ('Smartwatches',       36, r'smart ?watch|colorfit|wristphone|watch', r'smartwatch|wearable'),
 ('Smart rings',         4, r'ring', r'wearables ring'),
 ('Smartphones',        14, r'.', r'smartphone|mobiles & tablets'),
 ('Power banks & chargers', 16, r'power ?bank|wireless charger|magsafe.*(charger|power)', r'mobile acc|accessories|work essentials|power bank|charger'),
 ('Laptops & tablets',   6, r'.', r'laptops & computing|tablet'),
 ('Televisions',        16, r'tv|television|oled|qled', r'television'),
 ('Refrigerators',      20, r'.', r'refrigerator'),
 ('Washing machines',   18, r'.', r'washing machine'),
 ('Air conditioners',   14, r'.', r'air conditioner'),
 ('Microwaves & OTGs',  16, r'microwave|micro wave|\botg\b|oven|air fryer', r'microwave|kitchen appliance|ovenware|small home|small domestic|otg'),
 ('Water heaters',       8, r'.', r'water heater|swh'),
 ('Room heaters',        6, r'heater', r'room heater'),
 ('Fans & coolers',     14, r'fan|cooler', r'fan|air cooler'),
 ('Air purifiers',       8, r'purifier', r'.'),
 ('Mixer grinders',     20, r'mixer|grinder|juicer|blender', r'.'),
 ('Kettles, toasters & cooktops', 16, r'kettle|toaster|sandwich|induction|cooktop|rice cooker', r'.'),
 ('Cookware',           20, r'cookware|kadai|kadhai|tawa|fry ?pan|pressure cooker|casserole', r'kitchen|cookware|pressure|dining'),
 ('Dinner sets',        26, r'dinner set', r'.'),
 ('Glassware & mugs',   10, r'glass mugs|drinking glass|tumbler|mug set|coffee mug|\bmugs?\b', r'kitchen|dining|dinnerware'),
 ('Bottles & flasks',   20, r'bottle|flask', r'kitchen|dining|bottle|everyday carry'),
 ('Lunch boxes',         8, r'lunch|tiffin', r'kitchen|dining'),
 ('Bedsheets, towels & comforters', 12, r'bed ?sheet|dohar|comforter|blanket|quilt|towel|bath', r'.'),
 ('Luggage & bags',     30, r'trolley|suitcase|luggage|backpack|duffel|laptop bag|messenger|\btote\b|cabin', r'luggage|bag|suitcase|accessor|lifestyle|everyday'),
 ('Desk & work essentials', 10, r'stand|organiser|organizer|desk|wallet|pen', r'work essentials|everyday carry|corporate gifting acc'),
 ('Personal care',       8, r'trimmer|hair dryer|straightener|shaver|massager', r'.'),
 ('Fitness',             6, r'treadmill|yoga ?mat|dumbbell|cycle|exercise', r'sports|fitness'),
 ('Smart home & streaming', 8, r'echo|fire tv|smart plug|smart bulb|camera|doorbell', r'smart|lifestyle gadget|speakers|innovative'),
 ('Music players',       6, r'carvaan', r'.'),
 ('Gift vouchers',       4, r'gift voucher', r'.'),
]
JUNK = r'chimney|projector|dustbin|shelve|bench|provo plus|oscar plus|premia bldc|safesense|\bcase\b|cover|cable|strap|adapter|wall charger|raincoat|screen guard|tempered|exhaust fan|spare|replacement|filter only|\bAMC\b|plan\b|warranty|refill|stand only|jar only'

def norm(s): return re.sub(r'\s+',' ',re.sub(r'&amp;','&',s or '')).strip()
def base_key(brand,name,subcat=''):
    """One entry per model family: colour/size variants collapse (e.g. Marshall Major V Black / Midnight Blue)."""
    n=name.lower().replace(brand.lower(),' ')
    n=re.sub(r'[\(\[].*?[\)\]]',' ',n); n=re.sub(r'[^a-z0-9 ]',' ',n)
    words=[w for w in n.split() if w not in COLOURS and not re.fullmatch(r'ms|bt|eu|new|the|with|and|for|\d+w',w)]
    return brand.lower()+'|'+(subcat or '').lower()+'|'+' '.join(words[:2])
COLOURS=set('black white blue red green grey gray silver gold pink purple beige brown navy teal orange yellow maroon olive mint cream ivory champagne rose jet midnight space carbon matte pitch dark light sage cyan graphite bold cosmic frost'.split())

items=[]
for p in EXT:
    if not p['mrp'] or p['img_class'] not in ('own-site','brand-or-cdn','marketplace'): continue
    items.append({'id':p['id'],'brand':norm(p['brand']),'name':norm(p['name']),'cat':p['cat'],'subcat':p['subcat'],
                  'mrp':round(p['mrp']),'img':p['img'],'img_class':p['img_class'],'source':'range'})
for p in BW:
    items.append({'id':'BW-'+p['id'][:60],'brand':p['brand'],'name':norm(p['title']),'cat':p['cat'],'subcat':'',
                  'mrp':round(p['mrp'] or p['price']),'img':p['img'],'img_class':'bizwrap-site' if 'shopify' in p['img'] else 'marketplace','source':'bizwrapindia.com'})

def score(p):
    b=p['brand'].lower()
    s = 3.6 if b in PREMIUM else 2 if b in STRONG else 0.5
    s += {'bizwrap-site':1.2,'own-site':1,'brand-or-cdn':1,'marketplace':.75}[p['img_class']]
    s += min(math.log10(max(p['mrp'],100)),5)/2   # gift-worthy value, gently
    if p['source']=='bizwrapindia.com': s += .8      # already on our own website
    return s

top=[]; seen=set(); used_ids=set()
for g,quota,rx,crx in GROUPS:
    cands=[p for p in items if p['id'] not in used_ids and p['brand'].lower() not in SKIP_BRANDS
           and re.search(rx, f"{p['cat']} | {p['subcat']} | {p['name']}", re.I) and re.search(crx, f"{p['cat']} | {p['subcat']}", re.I)
           and not re.search(JUNK, p['name'], re.I) and p['mrp']>=299]
    cands.sort(key=score, reverse=True)
    picked=[]; per_brand=collections.Counter()
    cap=max(3, math.ceil(quota*.34))   # no single brand fills a category
    for p in cands:
        k=base_key(p['brand'],p['name'],p['subcat'])
        if k in seen or per_brand[p['brand'].lower()]>=cap: continue
        seen.add(k); per_brand[p['brand'].lower()]+=1; used_ids.add(p['id'])
        picked.append(dict(p, group=g, score=round(score(p),2)))
        if len(picked)>=quota: break
    top+=picked
    print(f'{g:28} {len(picked):3}/{quota}  ' + ', '.join(f'{b}:{n}' for b,n in per_brand.most_common(5)))
print('TOTAL',len(top))
json.dump({'note':'Shortlist for Instagram posts. No real sales data exists, so ranking = brand strength + gift value + photo quality, one per model, balanced by category. Each product may be posted ONCE (see data/used-products.json).',
           'products':top}, open(f'{WF}/data/top-500.json','w'), ensure_ascii=False, indent=1)
