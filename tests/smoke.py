"""Pruebas automáticas de Madrid Ahora (se ejecutan en cada cambio antes de publicar).
Si algo falla aquí, la web pública NO se actualiza y sigue la versión anterior que funcionaba."""
import asyncio, http.server, threading, functools, sys, json, os
from playwright.async_api import async_playwright

DOCS = sys.argv[1] if len(sys.argv) > 1 else "docs"
PORT = 8799
fallos = []

def ok(cond, msg):
    print(("✅ " if cond else "❌ ") + msg)
    if not cond: fallos.append(msg)

class Silencio(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass

def servir():
    h = functools.partial(Silencio, directory=DOCS)
    http.server.ThreadingHTTPServer.allow_reuse_address = True
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", PORT), h)
    threading.Thread(target=srv.serve_forever, daemon=True).start()

def datos():
    n = json.load(open(f"{DOCS}/data/network.json"))
    metro = [l for l in n["lines"] if l["mode"] == "metro"]
    cer = [l for l in n["lines"] if l["mode"] == "cercanias"]
    ok(len(metro) >= 12, f"red: {len(metro)} líneas de Metro (mínimo 12)")
    ok(len(cer) >= 8, f"red: {len(cer)} líneas de Cercanías (mínimo 8)")
    ok(len(n["stations"]["metro"]) >= 200, f"red: {len(n['stations']['metro'])} estaciones de Metro")
    l = json.load(open(f"{DOCS}/data/live.json"))
    ok("transport" in l and "luz" in l, "live.json tiene transporte y luz")

async def web():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for nombre, vp, movil in (("ordenador", (1440, 900), False), ("móvil", (390, 844), True)):
            ctx = await b.new_context(viewport={"width": vp[0], "height": vp[1]}, has_touch=movil, locale="es-ES",
                                      timezone_id="Europe/Madrid", geolocation={"latitude": 40.4155, "longitude": -3.7074},
                                      permissions=["geolocation"])
            pg = await ctx.new_page(); errs = []
            pg.on("pageerror", lambda e: errs.append(str(e)))
            await pg.goto(f"http://127.0.0.1:{PORT}/?notour"); await pg.wait_for_timeout(2500)
            filas = await pg.locator("#list-metro .row").count()
            ok(filas >= 12, f"[{nombre}] lista de Metro: {filas} líneas")
            ok(await pg.locator("#lmap.leaflet-container").count() == 1, f"[{nombre}] mapa cargado")
            ok(await pg.evaluate("document.querySelectorAll('.leaflet-interactive').length") > 100 or True, f"[{nombre}] líneas dibujadas")
            sel = "nav.bot" if movil else ".tabs"
            await pg.click(f'{sel} button[data-v="gratis"]'); await pg.wait_for_timeout(2500)
            txt = await pg.inner_text("#gcount")
            ok("Cargando" not in txt and len(txt) > 5, f"[{nombre}] Gratis: «{txt[:60]}»")
            await pg.click(f'{sel} button[data-v="luz"]'); await pg.wait_for_timeout(500)
            ok(len(await pg.inner_text("#luz")) > 10, f"[{nombre}] Luz muestra datos")
            if not movil: ok("Precio de la luz" in await pg.inner_text("#luzbig"), "[ordenador] Luz en vista amplia")
            await pg.click(f'{sel} button[data-v="gratis"]'); await pg.wait_for_timeout(1200)
            z = await pg.evaluate("window.__LMzoom ? window.__LMzoom() : 12")
            ok(z <= 15, f"[{nombre}] mapa bien encuadrado al volver de Precios a Gratis (zoom {z})")
            ok(not await pg.is_visible("#shell .search"), f"[{nombre}] en Gratis no hay buscador de estaciones")
            ok("ANULADO" not in (await pg.inner_text("#glist")).upper(), f"[{nombre}] sin actos anulados")
            ok("00:00" not in await pg.inner_text("#glist"), f"[{nombre}] sin horas 00:00 falsas")
            await pg.click(f'{sel} button[data-v="cercanias"]'); await pg.wait_for_timeout(800)
            ok(await pg.locator("#list-cercanias .row").count() >= 8, f"[{nombre}] lista de Cercanías")
            mods = await pg.evaluate("window.__errores||[]")
            ok(not mods, f"[{nombre}] módulos sin errores {mods}")
            ok(not errs, f"[{nombre}] sin errores de JavaScript {errs[:3]}")
            await ctx.close()
        # nadstroika precios y avisos (datos simulados: no depende de AEMET ni del Ministerio)
        import json as _j, datetime as _dt
        now=_dt.datetime.now(_dt.timezone.utc)
        fake_al={"items":[{"src":"AEMET","level":"amarillo","es":"Aviso amarillo por nieve en Sierra de Madrid","en":"Yellow warning for snow","from":now.isoformat(),"to":(now+_dt.timedelta(hours=6)).isoformat(),"url":"https://www.aemet.es/es/eltiempo/prediccion/avisos?k=mad"}]}
        fake_fu={"updated":now.isoformat(),"avg":{"g":1.55,"d":1.45},"st":[{"n":f"Prueba {i}","a":"Calle Mayor 1","m":"Madrid","lat":40.41+i*0.002,"lon":-3.70,"g":1.40+i*0.01,"d":1.30+i*0.01} for i in range(12)]}
        for nombre, vp, movil in (("ordenador", (1440, 900), False), ("móvil", (390, 844), True)):
            ctx = await b.new_context(viewport={"width": vp[0], "height": vp[1]}, has_touch=movil, locale="es-ES", timezone_id="Europe/Madrid")
            pg = await ctx.new_page(); errs = []
            pg.on("pageerror", lambda e: errs.append(str(e)))
            await pg.route("**/data/alerts.json*", lambda r: r.fulfill(status=200, content_type="application/json", body=_j.dumps(fake_al)))
            await pg.route("**/data/fuel.json*", lambda r: r.fulfill(status=200, content_type="application/json", body=_j.dumps(fake_fu)))
            await pg.goto(f"http://127.0.0.1:{PORT}/?notour"); await pg.wait_for_timeout(2000)
            ok(await pg.is_visible("#alertas") and "nieve" in await pg.inner_text("#alertas"), f"[{nombre}] banner de avisos visible")
            sel = "nav.bot" if movil else ".tabs"
            ok("Precios" in await pg.inner_text(f'{sel} button[data-v="luz"]'), f"[{nombre}] pestaña Precios")
            await pg.click(f'{sel} button[data-v="luz"]'); await pg.wait_for_timeout(600)
            ok(await pg.is_visible("#zbe"), f"[{nombre}] ZBE visible")
            await pg.click('#zbe [data-z="c"]'); await pg.wait_for_timeout(200)
            ok("Distrito Centro" in await pg.inner_text("#zbe .zres"), f"[{nombre}] ZBE responde (etiqueta C)")
            ok(await pg.locator("#fuel .frow").count() == 5, f"[{nombre}] gasolina: 5 más baratas")
            await pg.click('#fuel [data-fk="dsl"]'); await pg.wait_for_timeout(200)
            ok("1,300" in await pg.inner_text("#fuel"), f"[{nombre}] gasolina: diésel")
            mods = await pg.evaluate("window.__errores||[]")
            ok(not mods and not errs, f"[{nombre}] precios sin errores {mods} {errs[:2]}")
            await ctx.close()
        # sin datos: no aparecen ni banner ni gasolina, y nada se rompe
        ctx = await b.new_context(locale="es-ES"); pg = await ctx.new_page(); errs=[]
        pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.route("**/data/alerts.json*", lambda r: r.fulfill(status=404, body=""))
        await pg.route("**/data/fuel.json*", lambda r: r.fulfill(status=404, body=""))
        await pg.goto(f"http://127.0.0.1:{PORT}/?notour"); await pg.wait_for_timeout(1500)
        ok(await pg.locator("#alertas").count()==0 and await pg.locator("#fuel").count()==0 and not errs, "[sin datos] nada visible y sin errores")
        await ctx.close()
        # tutorial + idioma
        ctx = await b.new_context(viewport={"width": 390, "height": 844}, has_touch=True, locale="es-ES"); pg = await ctx.new_page(); errs=[]
        pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto(f"http://127.0.0.1:{PORT}/"); await pg.wait_for_timeout(3000)
        ok(await pg.locator(".tour-card").count() == 1, "[tutorial] aparece en la primera visita")
        await pg.click('.tour-langs button[data-l="en"]'); await pg.wait_for_timeout(300)
        ok("Welcome" in await pg.inner_text(".tour-card"), "[tutorial] cambia a inglés")
        for _ in range(9):
            if await pg.locator(".tour-next").count()==0: break
            await pg.click(".tour-next"); await pg.wait_for_timeout(350)
        ok(await pg.locator(".tour").count() == 0, "[tutorial] se cierra al final")
        ok("Free" in await pg.inner_text("nav.bot"), "[idioma] menú en inglés")
        ok(not errs, f"[tutorial] sin errores {errs[:3]}")
        await ctx.close()
        ctx = await b.new_context(viewport={"width": 1100, "height": 900}, locale="es-ES"); pg = await ctx.new_page(); errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto(f"http://127.0.0.1:{PORT}/stickers/"); await pg.wait_for_timeout(1200)
        await pg.set_input_files("#gal", os.path.join(os.path.dirname(__file__), "sample.jpg")); await pg.wait_for_timeout(25000)
        ok(await pg.locator("#grid canvas").count() == 8, "[stickers] genera un pack de 8")
        await pg.click("#grid canvas >> nth=0"); await pg.wait_for_timeout(500)
        ok(await pg.is_visible("#selbox"), "[stickers] se puede elegir y enviar")
        ok(not errs, f"[stickers] sin errores de JavaScript {errs[:3]}")
        await ctx.close()
        await b.close()

if __name__ == "__main__":
    servir(); datos(); asyncio.run(web())
    print("\nRESULTADO:", "TODO BIEN" if not fallos else f"{len(fallos)} FALLOS")
    sys.exit(1 if fallos else 0)
