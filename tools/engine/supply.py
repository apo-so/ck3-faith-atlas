"""Trace demand parameters into building tiers, amounts and scoped modifiers."""

import ast
import operator
import re
from collections import defaultdict
from fractions import Fraction as Q

from api_common import (
    N,
    dump,
    game,
    grouped,
    loc,
    locget,
    normalize,
    origin,
    parsef,
    pathline,
    paths,
    sha,
    src,
    srcdir,
    stage,
    tables,
)


def level(n):
    return ["0", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"][int(n)]


def refs_for(rows):
    return [p for r in rows for _, items in r["constant"].values() for p in items] + [
        p for r in rows for v in r["effects"] for p in v["v"][1]
    ]


def dedup(values):
    return list(dict.fromkeys(values))


act = dict(
    archers="弓手",
    archer_cavalry="弓骑兵",
    light_cavalry="轻骑兵",
    heavy_cavalry="重骑兵",
    heavy_infantry="重步兵",
    pikemen="长枪兵",
    skirmishers="散兵",
)


def compute(node, names):
    if isinstance(node, ast.Constant) and type(node.value) in [float, int]:
        return Q(str(node.value))
    if isinstance(node, ast.Name):
        return names[node.id]
    if isinstance(node, ast.UnaryOp) and isinstance(node.op, ast.USub):
        return -compute(node.operand, names)
    if isinstance(node, ast.BinOp):
        return {
            ast.Add: operator.add,
            ast.Sub: operator.sub,
            ast.Mult: operator.mul,
            ast.Div: operator.truediv,
        }[type(node.op)](compute(node.left, names), compute(node.right, names))
    raise RuntimeError(str(node))


def gather_parameters():
    index = defaultdict(list)
    for folder in (
        "culture/pillars",
        "culture/traditions",
        "culture/innovations",
        "religion/tenet_types",
    ):
        for name, v in tables("common/" + folder).items():
            for group in ["parameters", "personal_tenet_parameters"]:
                for key, _, line, _ in v.node(group):
                    index[key].append([name, group, pathline(v.path, line)])
    return index


def collect(index):
    rows = []
    for path in srcdir("common/buildings"):
        # Limit resolution to the exact occurrences of parameters owned by atlas entries.
        for top, v in grouped(path):

            def walk(n, parents):
                for key, x, no, op in n:
                    if isinstance(x, N):
                        walk(x, parents + [(key, no)])
                        continue
                    if (
                        key
                        not in (
                            "culture_parameter",
                            "not_culture_parameter",
                            "rite_parameter",
                            "not_rite_parameter",
                            "parameter",
                            "not_parameter",
                        )
                        or x not in index
                    ):
                        continue
                    if not parents or parents[-1][0] not in (
                        "trade_good_need",
                        "province_terrain_modifier",
                    ):
                        continue
                    context = {t: q for t, q, _, _ in n if not isinstance(q, N)}
                    mods = []
                    for scope, b, _, _ in n.node("modifiers"):
                        if isinstance(b, N):
                            mods.extend(
                                [[scope, attr, y, lin] for attr, y, lin, _ in b if not isinstance(y, N)]
                            )
                    rows.append(
                        dict(
                            key=x,
                            op=key,
                            building=top,
                            path=path,
                            line=no,
                            branch=parents,
                            fields=context,
                            modifiers=mods,
                        )
                    )

            walk(v, [])
    num = {}
    for path in srcdir("common/script_values"):
        for line, y in enumerate(src(path).splitlines(), 1):
            m = re.fullmatch(r"(\w+)\s*=\s*([A-Za-z_]\w*|[+-]?\d*\.?\d+)\s*", y.split("#")[0].rstrip())
            if m:
                num[m[1]] = (m[2], pathline(path, line))
    # Follow local read-time building constants without evaluating any runtime branch.
    localnums = {}
    paths = {}
    resolved = {}
    pv = "common/script_values/00_building_values.txt"
    for i, line in enumerate(src(pv).splitlines(), 1):
        match = re.fullmatch(r"(@?)(\w+)\s*=\s*(\S[^\n\#]*)", line.split("#")[0].strip())
        if not match:
            continue
        prefix, key, raw = match.groups()
        if not raw.startswith("@") and not re.fullmatch(r"[-+]?\d*\.?\d+\s*", raw):
            continue
        body = raw.strip().removeprefix("@[").removesuffix("]").removeprefix("@").strip()
        try:
            tree = ast.parse(body, mode="eval").body
            val = compute(tree, localnums)
            deps = [pathline(pv, i)] + [
                r for n in ast.walk(tree) if isinstance(n, ast.Name) for r in paths[n.id]
            ]
        except (SyntaxError, ValueError, KeyError, RuntimeError, ZeroDivisionError):
            continue
        if prefix:
            localnums[key] = val
            paths[key] = list(dict.fromkeys(deps))
        else:
            resolved[key] = float(val), list(dict.fromkeys(deps))

    def value(n):
        if n in resolved:
            return resolved[n]
        info = []
        seen = set()
        while n in num and n not in seen:
            seen.add(n)
            n, w = num[n]
            info.append(w)
        try:
            return float(n), info
        except (ValueError, TypeError):
            return None, info

    for r in rows:
        field = r["fields"]
        r["constant"] = {
            k: value(s)
            for k, s in field.items()
            if k not in ("trade_good", "trade_good_category", "terrain", "province_size")
            and value(s)[0] is not None
        }
        r["effects"] = [
            dict(scope=scope, key=key, raw=raw, v=value(raw), line=line)
            for scope, key, raw, line in r["modifiers"]
        ]
    return rows


types = {}
for file in (game / "common/modifier_definition_formats").glob("*.txt"):
    for k, n, l, op in parsef(file.relative_to(game).as_posix()):
        if isinstance(n, N):
            scale = 100 if n.first("percent") == "yes" else 1
            unit = ("%" if scale == 100 or n.first("already_percent") == "yes" else "") + (
                "／月" if n.first("suffix") == "MOD_MONTHLY_POSTFIX" else ""
            )
            types[k] = [scale, unit, file.relative_to(game).as_posix() + ":" + str(l)]
wanted = set()
missing = set()


def trans(key, depth=0):
    if depth > 7:
        return ""
    val = loc.get(key, "")
    if not val:
        return ""
    wanted.add(origin[key].relative_to(game).as_posix())
    val = re.sub(r"\$([\w.]+)\$", lambda m: trans(m[1], depth + 1), val)
    val = re.sub(r"#[A-Za-z0-9_]+ |#!", "", val)
    if not val or any(z in val for z in "[]$<>"):
        return ""
    return val


def buildlabel(key):
    m = re.match(r"(.*)_(\d+)$", key)
    fam = m[1] if m else key
    v = int(m[2]) if m else None
    for jn in [
        "building_type_" + fam + "_01",
        "building_type_" + fam + "_1",
        "building_type_" + key,
        "building_type_" + fam,
        fam,
        "building_" + key,
        key,
    ]:
        n = trans(jn)
        if n:
            return n + ((" " + level(v)) if v and v <= 10 else (" " + str(v) if v else ""))
    return key


directmap = dict(
    agricultural_tax_mult="农业税",
    artisan_tax_mult="工匠税",
    child_opinion="儿童好感",
    civic_tax_mult="市民税",
    control_baseline_add="控制力基准值",
    councillor_opinion="内阁成员好感",
    courtly_opinion="宫廷礼制封臣好感",
    domicile_monthly_gold_add="住所月度金钱",
    food_supply_add="食物供应",
    garrison_size="守军规模",
    glory_hound_opinion="追名逐利封臣好感",
    guest_opinion="宾客好感",
    herd_gain_mult="牧群增长",
    knight_effectiveness_mult="骑士战斗力",
    maritime_tax_mult="海事税",
    minority_opinion="少数群体好感",
    monthly_barter_goods="易货商品",
    monthly_civic_tax="市民税",
    monthly_commerce_tax="商业税",
    monthly_dynasty_prestige_mult="宗族威望",
    monthly_legitimacy_add="正统性",
    monthly_maritime_tax="海事税",
    monthly_mining_tax="采矿税",
    monthly_piety="虔诚",
    monthly_popular_opinion_change_when_below_baseline_add="低于基准时的民众好感变化",
    monthly_prestige="威望",
    monthly_province_size_change_when_below_baseline_add="低于基准时的聚落规模变化",
    monthly_religious_tax="宗教税",
    monthly_urban_tax="城市税",
    popular_opinion_add="民众好感",
    prosperity_growth="繁荣度增长",
    prosperity_growth_factor="繁荣度增长",
    province_size_baseline_add="聚落规模基准值",
    religious_tax_mult="宗教税",
    siege_phase_time="围城阶段时长",
    spouse_opinion="配偶好感",
    travel_danger="旅行危险",
    tribal_tax_mult="部落税",
    urban_tax_mult="城市税",
    vassal_barter_goods_contribution_mult="封臣易货商品贡献",
    vassal_herd_contribution_mult="封臣牧群贡献",
    vassal_piety_contribution_mult="封臣虔诚贡献",
)


def effectlab(key):
    if key in directmap:
        return directmap[key]
    if key.startswith("stationed_"):
        for tail, title in dict(
            control_value_add="控制力",
            damage_mult="伤害",
            toughness_mult="坚韧",
            maintenance_high_modifier="完全维护费",
            maintenance_low_modifier="低额维护费",
        ).items():
            if key.endswith("_" + tail):
                return (
                    "驻扎"
                    + (act | {"maa": "兵士", "elephant_cavalry": "象骑兵", "camel_cavalry": "骆驼骑兵"})[
                        key[10 : -(len(tail) + 1)]
                    ]
                    + title
                )
    if key.startswith("trade_"):
        for tail, title in {
            "production_mult": "产量",
            "production_add": "产量",
            "buy_price_mult": "购买价",
        }.items():
            if key.endswith("_" + tail):
                val = key[: -(len(tail) + 1)]
                return (trans(val) or val) + title
    return key


def num(x):
    return format(x, "+.7g").replace("-", "−")


def fxlab(key, val, times=1):
    a = types.get(key)
    if a is None:
        missing.add(key)
        return effectlab(key) + " " + num(val * times) + "（脚本原值）"
    mul, unit, fr = a
    return effectlab(key) + " " + num(val * times * mul) + unit


scope_cn = dict(
    province_modifier="地产",
    character_modifier="建筑持有者",
    county_modifier="伯爵领",
    market_modifier="市场",
    county_holder_character_modifier="伯爵领持有者",
)


def demands(rows):
    sups = {}
    untranslated = set()
    rawrows = [r for r in rows if r["branch"][-1][0] == "trade_good_need"]
    rawrows.sort(key=lambda r: (r["path"], r["line"]))
    for a in rawrows:
        k = a["key"]
        locid = a["path"] + ":" + str(a["branch"][-1][1])
        if locid in sups:
            sups[locid]["keys"].append(k)
            continue
        detail = a["fields"]
        good = detail.get("trade_good", detail.get("trade_good_category"))
        bname = buildlabel(a["building"])
        gname = trans(good) or good
        if bname == a["building"]:
            untranslated.add(bname)
        raw = detail.get("can_be_filled_multiple_times")
        cap = int(raw) if raw is not None else None
        quantity = a["constant"]["amount"][0]
        assert quantity > 0
        effs = []
        refs = [locid, *refs_for([a])]
        full = []
        for e in a["effects"]:
            n = e["key"]
            v = e["v"][0]
            assert v is not None
            effs.append(scope_cn[e["scope"]] + " · " + fxlab(n, v))
            if cap:
                full.append(fxlab(n, v, cap))
            if n in types:
                refs.append(types[n][2])
            refs.append(a["path"] + ":" + str(e["line"]))
        assert effs
        requirements = {
            key: v
            for key, v in detail.items()
            if key not in ("amount", "trade_good", "trade_good_category", "can_be_filled_multiple_times")
        }
        sups[locid] = dict(
            keys=[k],
            building=a["building"],
            bn=bname,
            good=good,
            gn=gname,
            qty=quantity,
            cap=cap,
            each=effs,
            full=full,
            conditions=requirements,
            sources=dedup(refs),
        )
    for s in wanted:
        if s not in paths:
            paths[s] = sha(game / s)
    if untranslated:
        raise ValueError("Missing building names: " + str(sorted(untranslated)))
    report = list(sups.values())
    dump(stage / "building-sources.json", report)
    return report


def village(rows):
    cols = [
        "building_slots_for_host_district",
        "defender_holding_advantage",
        "stationed_maa_control_value_add",
    ]
    hit = defaultdict(dict)
    for o in rows:
        if o["op"] == "parameter" and o["key"] in (
            "hills_villages_building_slot",
            "hills_villages_defender_bonuses",
        ):
            assert o["fields"]["terrain"] == "hills"
            for field, item in o["constant"].items():
                if field in cols:
                    hit[o["building"]][field] = normalize(item[0])
    assert len(hit) == 4, hit
    return [[hit["pb_villages_%02d" % i][q] for q in cols] for i in range(1, 5)]


def attach(code, db, definitions, rows):
    objs = {**db["T"], **db.get("I", {}), **db.get("P", {})}
    s = demands(rows)
    defs = definitions
    labels = dict(
        alcohol_forbidden="禁酒",
        leather_forbidden="禁用皮革",
        meat_forbidden="禁食肉类",
        meat_forbidden_temples="神殿禁肉",
        mummification_funeral="木乃伊葬礼",
        clerical_function_temple_district_comfort_popular_opinion="祭司职责使宗教区的舒适品提高民众好感",
        clerical_function_temple_district_votive_maa_toughness="祭司职责使献仪提高驻扎兵士坚韧",
        luxury_forbidden="禁用奢侈品",
        clothes_need_suppressed="免除衣物需求",
        communion_wine="圣餐用酒",
        training_grounds_cavalry_horse_need="骑兵文化训练场用马",
        vegetarianism_no_meat_buildings="素食传统",
        hetaireia_guard="东罗马卫队",
        poverty_luxury_modest="神贫誓愿",
    )
    keys = set(q for row in s for q in row["keys"])
    param = {q: list(dict.fromkeys(k for k, t, _ in defs[q] if t == "parameters")) for q in sorted(keys)}
    which = defaultdict(list)
    for q, members in param.items():
        labels.setdefault(
            q,
            "、".join(
                (objs[k]["n"] if k in objs else (locget(k + "_name") or locget(k) or k))
                for k in members[:2]
            )
            + ("等" if len(members) > 2 else ""),
        )
        for k in members:
            which[k].append(q)

    def as_num(st):
        m = re.fullmatch(r"(.+?) ([+−-])([\d.]+)(%?)(／月)?(（脚本原值）)?", st)
        assert m, st
        name, sg, val, pct, mo, _ = m.groups()
        return [name, normalize(float(val) * (1 if sg == "+" else -1)), pct + (mo or "")]

    links = []
    for j, row in enumerate(s):
        cn = row["conditions"]
        pos = []
        neg = []
        more = []
        for typ, k in cn.items():
            if "parameter" in typ:
                (neg if typ.startswith("not_") else pos).append(k)
            elif typ == "province_size":
                more.append(f"聚落规模 {k}")
            elif typ == "is_coastal" and k == "yes":
                more.append("沿海")
            elif typ == "potential_trade_good" and k == "trade_good_wool":
                more.append("可生产羊毛")
            else:
                raise ValueError(cn)
        assert set(pos + neg).issubset(labels) and set(row["keys"]).issubset(pos + neg), row
        name, lev = (
            re.match(r"^(.+?) ([IVX]+)$", row["bn"]).groups()
            if re.search(r" [IVX]+$", row["bn"])
            else (row["bn"], "单级")
        )
        links.append(
            dict(
                id=j,
                b=name,
                l=lev,
                g=row["gn"],
                q=normalize(row["qty"]),
                m=row["cap"],
                e=[as_num(u) for u in row["each"]],
                yes=pos,
                no=neg,
                andAlso=more,
            )
        )
    keys2 = set(objs)
    idx = {k: v for k, v in sorted(which.items()) if k in keys2}
    pool = set(p for ps in idx.values() for p in ps)
    rr = [row for row in links if pool.intersection(row["yes"] + row["no"])]
    used = set(q for row in rr for q in row["yes"] + row["no"])
    db["provision"] = dict(
        by=idx,
        names={k: objs[k]["n"] for k in idx},
        labels={q: labels[q] for q in sorted(used)},
        rows=rr,
    )
    for k, v in idx.items():
        ids = [row for row in rr if set(v).intersection(row["yes"] + row["no"])]
        assert ids
        objs[k]["products"] = " ".join(
            dict.fromkeys(t for rr0 in ids for t in (rr0["b"], rr0["g"], *[x[0] for x in rr0["e"]]))
        )
