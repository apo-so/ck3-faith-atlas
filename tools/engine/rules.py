"""Religion, current scope of every modifier, peace threshold and supply."""

import re

from api_common import constants, encode, labels_for, load, normalize, stage
from supply import attach, collect, gather_parameters


def rebuild():
    f = load(stage / "faith/atlas.json")
    keys = set(
        re.findall(
            r'"((?:trade_category_\w+_xp_gain_mult|church_holding_\w+|tolerance_advantage_mod))"',
            encode(f),
        )
    )
    r = {"effects": labels_for(keys), "base": constants()}

    def rows(obj):
        if isinstance(obj, list):
            if (
                len(obj) >= 3
                and isinstance(obj[2], str)
                and obj[2] in r["effects"]
                and isinstance(obj[0], str)
                and not obj[0].endswith("modifier")
                and isinstance(obj[1], str)
                and re.match("^[+−0-9-]", obj[1])
            ):
                obj[0] = r["effects"][obj[2]]
            else:
                for x in obj:
                    rows(x)
        elif isinstance(obj, dict):
            for x in obj.values():
                rows(x)

    for code in ["T", "D", "S", "R", "L", "F"]:
        rows(f[code])
    f["peaceDays"] = normalize(r["base"]["TIME_AT_PEACE_FOR_PIETY"])
    f["T"]["tenet_pacifism"]["duration"] = (
        "统治者连续和平满 " + str(f["peaceDays"]) + " 天后，每月虔诚 +1。"
    )
    index = gather_parameters()
    attach("F", f, index, collect(index))
    return f
