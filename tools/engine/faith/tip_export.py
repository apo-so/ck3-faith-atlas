"""Extra material for offline object tooltips. Read the same installation as extract.py."""

import re
from pathlib import Path

from ck import D, G, N, R, S, T, g, raw, read, save, sources
from extract import images, img, manual, missing, mods, replace_loc, tr, uniq, used
from PIL import Image

for file in [
    "gui/texticons.gui",
    "gui/shared/cooltip.gui",
    "gui/preload/tooltip.gui",
    "common/defines/00_defines.txt",
    "common/defines/graphic/00_graphics.txt",
]:
    read(g / file)
manual.update(
    dict(
        zip(
            "enemy_hostile_scheme_success_chance_growth_add enemy_personal_scheme_success_chance_growth_add owned_personal_scheme_success_chance_add owned_hostile_scheme_success_chance_growth_add owned_personal_scheme_success_chance_growth_add epidemic_travel_danger same_heritage_county_advantage_add great_project_build_speed build_piety_cost prosperity_growth build_herd_cost negate_learning_penalty_add county_fertility_growth_add county_fertility_growth_mult build_prestige_cost taiga_max_combat_roll".split(),
            "敌方敌对计谋成功率增长|敌方私人计谋成功率增长|私人计谋成功率|敌对计谋成功率增长|私人计谋成功率增长|疫病旅行危险度|相同传承伯爵领的优势|大型工程建造时间|建造虔诚花费|繁荣度增长|建造畜群花费|抵消学识惩罚|伯爵领肥沃度增长|伯爵领肥沃度增长|建造威望花费|针叶林最大战斗掷骰".split(
                "|"
            ),
            strict=True,
        )
    )
)
for k, n in zip(
    "archers heavy_infantry light_cavalry archer_cavalry skirmishers".split(),
    "弓手 重步兵 轻骑兵 弓骑兵 散兵".split(),
):
    for tail, t in [("_damage_mult", "伤害"), ("_toughness_mult", "坚韧")]:
        manual[k + tail] = n + t
sites = {}
for k, a in S.items():
    m = {}
    for field in [
        "county_holder_character_modifier",
        "county_modifier_scaled",
        "faith_character_modifier",
        "faith_character_modifier_scaled",
    ]:
        parts = []
        for r in a.all(field):
            if "scaled" in field:
                assert r.first("scale") == "holy_site_total_artifact_rarity", (k, r)
            parts += mods(N(v for v in r if v[0] != "scale"))
        if parts:
            m[field] = parts
    sites[k] = dict(
        fx=m,
        p=uniq(
            [tr("holy_site_parameter_" + i) for i in a.node("parameters").names()]
            + [tr("holy_site_" + k + "_effects")]
        ),
    )
traitsExtra = {}
terms = {}
more = set()
for a in [*T.values(), *D.values(), *R.values()]:
    for slot in ["virtues", "sins"]:
        for k in a.node("traits").node(slot).names():
            n = tr("trait_" + k, k, "trait_" + k + "_name") or k
            if n in traitsExtra:
                continue
            icon = img(
                k,
                "traits",
                [k, k.removeprefix("lifestyle_"), k + "_1", k.removeprefix("lifestyle_") + "_1"],
                72,
            )
            traitsExtra[n] = dict(
                n=n,
                key=k,
                art=icon,
                desc=tr(
                    "trait_" + k + "_desc",
                    "trait_" + k + "_fallback_desc",
                    "trait_" + k + "_1_desc",
                    "trait_" + k.removeprefix("lifestyle_") + "_1_desc",
                    "trait_" + k + "_character_desc",
                ),
            )
    for slot in ["parameters", "personal_tenet_parameters"]:
        for i in a.node(slot).names():
            if tr("doctrine_parameter_" + i):
                terms[i] = tr("doctrine_parameter_" + i)
                more.update(re.findall(r"\[([a-z_]+)\|[Ee]", raw("doctrine_parameter_" + i)))
concepts = {}


def concept(k):
    a = "game_concept_" + k
    n = tr(a, a + "s")
    d = tr(a + "_desc", a + "s_desc")
    if n and d and "〈" not in d and not re.search("[a-z]+_[a-z]+", d):
        concepts[k] = dict(n=n, desc=d)


for k in sorted(
    more.union(
        "tenet doctrine doctrines core_tenet faith religion rite personal_tenet spiritual_fulfillment virtue_weight virtue sin holy_site eminent_holy_site piety tenet_status core_tenet_status known_tenet_status unknown_tenet_status prohibited_tenet_status permitted_tenet_status rite_divergence head_of_faith head_of_rite trait fervor organized unreformed holy_relic".split()
    )
):
    concept(k)
# Preserve explicit game links. Matching unmarked Chinese substrings mistakes e.g. a ban on alcohol for tenet status.
texticons = {
    k: path
    for k, path in re.findall(
        r'icon\s*=\s*(\w+)\s+iconsize\s*=\s*\{\s*texture\s*=\s*"gfx/interface/icons/([^"]+)\.dds"',
        read(g / "gui/texticons.gui"),
    )
}


def resolve_concept(k):
    for a in [
        k,
        k.removesuffix("s"),
        dict(
            core_tenet="tenet",
            excommunicated="excommunication",
            virtuous="virtue",
            sinful="sin",
            building_needs="building_need",
        ).get(k),
    ]:
        if not a:
            continue
        if a not in concepts:
            concept(a)
        if a in concepts:
            return a
    return ""


def markup(k, text):
    # Mark ids before simplifying game localization. Never alter the resolved text.
    rawline = raw("doctrine_parameter_" + k)
    for _ in range(6):
        nxt = re.sub(r"\$([\w.]+)\$", lambda m: raw(m[1]) or m[0], rawline)
        if nxt == rawline:
            break
        rawline = nxt
    marks = []

    def mark(m):
        t = m[0]
        if t[0] == "@":
            x = t[1:-1]
            if x == "piety_icon":
                tag = "@piety"
            elif x in texticons:
                a = Path(texticons[x])
                if a.name == "tax_types":
                    # gui/texticons.gui uses 1-based frame 8 for religious tax, 128 px each.
                    assert x == "religious_tax_icon" and re.search(
                        r"icon\s*=\s*religious_tax_icon\s+iconsize\s*=\s*\{.{0,220}?frame\s*=\s*8\b",
                        read(g / "gui/texticons.gui"),
                        re.S,
                    )
                    assert Image.open(g / "gfx/interface/icons/tax_types.dds").size == (1280, 128)
                key = img(x, a.parent.as_posix(), [a.name], 420 if a.name == "tax_types" else 42)
                if not key:
                    return t
                tag = "@" + key
            else:
                return t
        else:
            match = re.match(r"\[(?:Concept\(\s*')?([a-z_]+)(?:'|\||\])", t)
            if not match:
                return t
            tag = resolve_concept(match[1])
            if not tag:
                return t
        marks.append(tag)
        return "\ue000" + str(len(marks) - 1) + "\ue001" + t + "\ue002"

    parsed = replace_loc(re.sub(r"@[\w]+!|\[[^\]]+\]", mark, rawline))
    parts = []
    at = 0
    for m in re.finditer("\ue000(\\d+)\ue001([^\ue002]*)\ue002", parsed):
        if m.start() > at:
            parts.append(["", parsed[at : m.start()]])
        parts.append([marks[int(m[1])], m[2]])
        at = m.end()
    if at < len(parsed):
        parts.append(["", parsed[at:]])
    if not marks or "".join(b for a, b in parts) != text:
        return []
    return parts


spans = {k: a for k, text in terms.items() if (a := markup(k, text))}
groupIcons = {
    k: q
    for k, a in G.items()
    if a.first("category") not in ("main_group", "special")
    and (q := img(k, "faith_doctrine_groups", [a.first("icon"), k], 96))
}
print("explicit linked effects", len(spans), "groups", len(groupIcons))
for code in ("06", "02"):
    q = img(code, "spiritual_fulfillment_levels", ["spiritual_fulfillment_" + code], 48)
    images["fulfill" + code] = images.pop(q)
defs = (g / "common/defines/00_defines.txt").read_text("utf-8-sig")
mult = {k: float(v) for k, v in re.findall(r"SPIRITUAL_FULFILLMENT_MULT_(\w+)\s*=\s*([\d.]+)", defs)}
div = dict(
    zip(
        ("unknown", "known", "prohibited", "permitted", "core"),
        map(int, re.search(r"TENET_STATUS_DIVERGENCE\s*=\s*\{([^}]+)", defs)[1].split()),
        strict=True,
    )
)
assert mult["CORE_TENET"] == 2 and mult["PERMITTED_TENET"] == 0.5
for name in ("tooltip_bg", "tooltip_frame"):
    art = img(name, "../skins/christian", [name], 640)
    assert art
    images[name] = images.pop(art)
for p in used:
    read(p)
save(
    "tips.json",
    dict(
        spans=spans,
        groupIcons=groupIcons,
        div=div,
        mult=mult,
        sites=sites,
        traits=traitsExtra,
        concepts=concepts,
        terms=terms,
    ),
)
save("tipart.json", images)
save("tip_sources.json", sources)
print("sites", len(sites), "traits", len(traitsExtra), "concepts", len(concepts), "terms", len(terms))
print(
    [
        (v["key"], v["n"], bool(v["desc"]), v["art"])
        for v in traitsExtra.values()
        if not (v["art"] and v["desc"])
    ]
)
print(missing["modifier"])
