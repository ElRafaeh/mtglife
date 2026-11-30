# Contador MTG

Contador de vidas para Magic: The Gathering (Commander) que corre como aplicación
web (WAF / mesquite) en un Kindle con jailbreak.

## Qué hace

- De 2 a 6 jugadores, con vidas iniciales de 40, 30 o 20.
- Varias disposiciones de mesa por número de jugadores (arriba, abajo y laterales),
  con cada panel girado hacia quien se sienta en ese lado.
- Veneno, impuesto de comandante y daño de comandante (con compañero).
- Monarca e iniciativa.
- Dados y sorteo de quién empieza.
- La partida se guarda en `localStorage`.

## Archivos

| Archivo | Para qué |
| --- | --- |
| `config.xml` | Manifiesto del widget para el Kindle (id `com.local.mtglife`). |
| `index.html` | Página de arranque; muestra en pantalla los errores de JavaScript. |
| `script.js` | Toda la aplicación. |
| `style.css` | Estilos. |
| `fullscreen.sh` | Lanza `xtitle.lua` para quitar las barras del sistema. |
| `xtitle.lua` | Cambia el título de la ventana X (`PC:TS` → `PC:N`) para ir a pantalla completa. |

## Requisitos

- Kindle con jailbreak, con la carpeta copiada en `/mnt/us/mtglife`.
- KOReader instalado en `/mnt/us/koreader`: la pantalla completa usa su `luajit`.

## Notas de desarrollo

El navegador del Kindle es un WebKit 533, así que el código es ES5 puro
(sin `let`/`const` ni funciones flecha) y el CSS no usa flexbox, variables ni `vh`/`vw`.

`script.js` funciona también en un navegador normal: si existe `window.MTG_PREVIEW`,
lo usa en lugar de las APIs del Kindle.
