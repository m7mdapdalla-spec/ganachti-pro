#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Basic integrity checks for local factory JSON data.
Runs on files that exist; skips missing ones (data may be gitignored).
"""
import json, os, sys
from collections import Counter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
errors = []
warns = []

def load(name):
    p = os.path.join(ROOT, name)
    if not os.path.exists(p):
        return None
    try:
        return json.load(open(p, encoding='utf-8'))
    except Exception as e:
        errors.append(f'{name}: invalid JSON: {e}')
        return None

recipes = load('recipes.json')
orders = load('orders.json')
rec_by_id = {}
if recipes:
    rs = recipes.get('recipes', [])
    ids = [r.get('id') for r in rs]
    codes = [r.get('code') for r in rs]
    dup_ids = [x for x,c in Counter([i for i in ids if i]).items() if c>1]
    dup_codes = [x for x,c in Counter([i for i in codes if i]).items() if c>1]
    if dup_ids: errors.append(f'recipes: duplicate ids {dup_ids[:5]}')
    if dup_codes: errors.append(f'recipes: duplicate codes {dup_codes[:5]}')
    for r in rs:
        rid=r.get('id'); rec_by_id[rid]=r
        L=r.get('ingredients') or []
        if not L: warns.append(f"{r.get('code')} {r.get('name')}: no ingredients")
        tot=sum(float(i.get('percentage') or 0) for i in L)
        if r.get('qtyMode')=='base':
            # في وضع الأساس: أول مكوّن هو الأساس = 100%، والباقي يُضاف فوقه
            base = float(L[0].get('percentage') or 0)
            if abs(base-100) > 0.01: warns.append(f"{r.get('code')}: base ingredient {base:.3f}% != 100")
        # other recipes are as-entered; totals are informational only (not errors)
        for i in L:
            if not str(i.get('name','')).strip(): errors.append(f"{r.get('code')}: empty ingredient name")
            if float(i.get('percentage') or 0) < 0: errors.append(f"{r.get('code')}: negative percentage")

if orders:
    os_ = orders.get('orders', [])
    nums = [o.get('number') for o in os_]
    dup_nums=[x for x,c in Counter([n for n in nums if n is not None]).items() if c>1]
    if dup_nums: errors.append(f'orders: duplicate numbers {dup_nums[:10]}')
    nextn = orders.get('next_number')
    if nextn is not None and nums:
        mx=max([n for n in nums if isinstance(n,int)], default=0)
        if nextn <= mx: errors.append(f'orders: next_number {nextn} <= max order {mx}')
    for o in os_:
        rid=o.get('recipe_id')
        if rid and rec_by_id and rid not in rec_by_id:
            errors.append(f"order #{o.get('number')}: missing recipe_id {rid}")
        q=o.get('quantity')
        if q is None or float(q) <= 0: errors.append(f"order #{o.get('number')}: invalid quantity {q}")
        st=o.get('status')
        if st not in (None,'','منجز','منتهي','قيد التنفيذ','قيد الانتاج','قيد الإنتاج','ملغي','معلق'):
            warns.append(f"order #{o.get('number')}: unusual status {st}")

print(f'files: recipes={"yes" if recipes else "no"} orders={"yes" if orders else "no"}')
print(f'errors={len(errors)} warnings={len(warns)}')
for e in errors[:60]: print('ERR:', e)
for w in warns[:40]:
    try:
        print('WARN:', w)
    except Exception:
        print('WARN:', w.encode('ascii','replace').decode())
sys.exit(1 if errors else 0)
