from django import template

register = template.Library()

@register.inclusion_tag("curtains/curtains.html")
def curtains(rows=64, controls=True):
    rows = max(8, int(rows))
    return {"rows": range(rows), "n": rows, "controls": controls}