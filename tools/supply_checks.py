"""Exercise every unique building demand, its trigger, maximum and zero state."""

from tools.pipeline import ROOT, read, ensure
from decimal import Decimal


def number(x):
    return format(Decimal(str(x)).normalize(), "f")


def effect_list(row, count):
    return [
        name + ("+" if value > 0 else "") + number(Decimal(str(value)) * count) + unit
        for name, value, unit in row["e"]
    ]


def payload(book, key, row):
    own = set(book["by"][key])
    positive = bool(own.intersection(row["yes"]))
    negative = bool(own.intersection(row["no"]))
    ensure(positive != negative, "Ambiguous self condition on " + str(row["id"]))
    extra = [q for q in row["yes"] if q not in own]
    size = None
    for term in row["andAlso"]:
        if term.startswith("聚落规模 "):
            size = term.split(" ")[1]
        else:
            extra.append(term)
    cap = row["m"] or 1
    return dict(
        i=row["id"],
        good=row["g"],
        where=row["b"] + (" " + row["l"] if row["l"] != "单级" else ""),
        max=cap,
        qty=row["q"],
        used=positive,
        flags=extra,
        size=size,
        hard=row["m"] is not None,
        each=effect_list(row, 1),
        full=effect_list(row, cap),
    )


def test_supplies(page, db, uri, start, link, short):
    rows = db["provision"]
    expected = {item["id"]: item for item in rows["rows"]}
    left = set(expected)
    by = {
        name: set(item["id"] for item in rows["rows"] if set(ps).intersection(item["yes"] + item["no"]))
        for name, ps in rows["by"].items()
    }
    out = []
    driver = read(ROOT / "tools/supply_controls.js")
    while left:
        key = max(by, key=lambda k: len(by[k] & left))
        selected = sorted(by[key] & left)
        ensure(selected, "No public entry covers " + str(min(left)))
        left.difference_update(selected)
        group = next(group for group in ["P", "T", "I"] if key in db.get(group, {}))
        start(page, link(uri, group, key))
        page.locator('[data-prov="' + key + '"]').wait_for()
        if short:
            selected = selected[:2]
        for n in range(0, len(selected), 12):
            cases = [payload(rows, key, expected[i]) for i in selected[n : n + 12]]
            seen = page.evaluate(driver, cases)
            ensure([r["i"] for r in seen] == [r["i"] for r in cases], key + " missing supply case")
            for obs in seen:
                ensure(not obs["errors"], (key, obs))
                out.append(obs)
        if short:
            break
    if not short:
        ensure(len(out) == len(expected) == len({r["i"] for r in out}), "Wrong supply coverage")
    return out
