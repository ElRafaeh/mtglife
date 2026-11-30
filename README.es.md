# MTG Life

[English](README.md) · **Español**

Contador de vidas para Magic: The Gathering, pensado para Commander, que convierte
un Kindle con jailbreak en el marcador de la mesa. Tinta electrónica en el centro,
cada jugador ve su panel girado hacia su asiento y la batería dura semanas.

<img src="docs/screenshots/es/board.png" alt="Tablero de cuatro jugadores" width="720">

> Las capturas están hechas en un navegador a 1648 × 1236. La interfaz se adapta al
> tamaño de la pantalla, así que en el dispositivo se ve igual salvo por la tipografía.

## Características

### Tablero

- De 2 a 6 jugadores, con vida inicial de 40, 30 o 20.
- Toca la mitad izquierda de tu panel para restar 1 y la derecha para sumar 1.
  Los botones `−5` y `+5` están en la fila de abajo.
- Debajo de la vida aparece durante unos segundos el cambio acumulado (`−2`, `+7`…),
  para comprobar de un vistazo lo que acabas de apuntar.
- Cada panel muestra las fichas de su jugador: veneno, impuesto de comandante,
  monarca e iniciativa.
- Un jugador muere al llegar a 0 vidas, 10 contadores de veneno o 21 de daño de un
  mismo comandante. Su panel se pone gris con una calavera.

### Mesas

Cada número de jugadores tiene varias disposiciones: asientos arriba, abajo y en los
laterales. Cada panel se gira hacia quien se sienta en ese lado.

<img src="docs/screenshots/es/layouts.png" alt="Selector de jugadores y disposición" width="720">

Así queda una mesa de seis con dos jugadores en los laterales, uno de ellos eliminado:

<img src="docs/screenshots/es/six.png" alt="Mesa de seis jugadores con laterales" width="720">

### Daño de comandante

Pulsa **Comandante** en tu panel. Toda la mesa se orienta hacia ti: tu panel muestra
tu vida y los demás, el daño que te ha hecho el comandante de cada rival. Al apuntar
daño se descuenta también de tu vida. Con **+ Compañero** un rival pasa a tener dos
comandantes, cada uno con su cuenta.

<img src="docs/screenshots/es/commander.png" alt="Modo daño de comandante" width="720">

### Más contadores

El botón **Más** abre la ficha del jugador, girada hacia él: veneno, impuesto de
comandante (de 2 en 2), monarca, iniciativa, compañero y eliminado.

<img src="docs/screenshots/es/more.png" alt="Ficha Más de un jugador" width="720">

### Menú

El botón redondo del centro de la mesa abre el menú. También se abre deslizando el
dedo hacia abajo y se cierra deslizando hacia arriba.

<img src="docs/screenshots/es/menu.png" alt="Menú abierto" width="720">

- **Reiniciar** pide confirmación, empieza una partida nueva y sortea quién empieza.
- **Azar** tiene d20, d6, moneda y el sorteo de quién empieza, que va iluminando
  paneles alrededor de la mesa hasta pararse en uno.
- **Ajustes** cambia jugadores y mesa, vida inicial, pantalla horizontal o vertical,
  si la fila de arriba se gira hacia los jugadores de enfrente y el idioma.
- **Salir** cierra la aplicación.

<img src="docs/screenshots/es/random.png" alt="Pantalla de azar" width="720">

La partida se guarda sola: si cierras la app o se apaga el Kindle, al volver sigue
donde estaba.

### Idioma

La app está en inglés y en español. Se cambia en el menú, dentro de **Ajustes**, con
la fila **Language / Idioma**, y la elección se guarda con la partida.

<img src="docs/screenshots/es/settings.png" alt="Ajustes, con la fila de idioma" width="720">

## Requisitos

- Un Kindle con jailbreak. Está desarrollado y probado en el Kindle básico de 2022
  (11.ª generación, pantalla de 6 pulgadas). Como todo se dibuja en proporción al
  tamaño de la pantalla, debería funcionar igual en otros modelos, pero no está
  probado en ninguno más.
- Soporte para *scriptlets*: los `.sh` de la carpeta `documents` que aparecen en la
  biblioteca como si fueran libros. Lo añade el Universal Hotfix que se instala con
  el jailbreak.
- [KOReader](https://github.com/koreader/koreader) instalado en `/mnt/us/koreader`.
  Solo hace falta para la pantalla completa; sin él la app funciona, pero con las
  barras del sistema encima. Más abajo se explica por qué.

## Instalación

No hace falta instalar nada en el ordenador: son siete archivos que se copian al
Kindle. Descarga o clona este repositorio y conecta el Kindle por USB.

### A mano, en cualquier sistema

1. Crea una carpeta `mtglife` en la raíz del Kindle y copia dentro el contenido de
   `app/`. En el dispositivo tiene que quedar en `/mnt/us/mtglife`, con `index.html`
   y `config.xml` directamente dentro.
2. Copia `MTGLife.sh` a la carpeta `documents` del Kindle.
3. Expulsa el Kindle. En la biblioteca aparecerá **MTG Life** con su icono.
4. Ábrelo como si fuera un libro.

Puedes hacerlo arrastrando con el explorador de archivos o desde la terminal.

### Linux y macOS, desde la terminal

Desde la carpeta del repositorio, cambiando `KINDLE` por la ruta donde se haya
montado el tuyo:

```sh
KINDLE="/media/$USER/Kindle"      # en macOS suele ser /Volumes/Kindle
mkdir -p "$KINDLE/mtglife"
cp app/* "$KINDLE/mtglife/"
cp MTGLife.sh "$KINDLE/documents/"
sync
```

Después expúlsalo desde el sistema antes de desenchufar el cable.

### Windows, con el script

`tools/deploy.ps1` hace esas mismas copias. Si el Kindle no está en `D:`, indica su
letra con `-Drive`:

```powershell
.\tools\deploy.ps1
.\tools\deploy.ps1 -Drive E:
```

### Notas

Las rutas están escritas dentro de `MTGLife.sh` y `app/fullscreen.sh`. Si quieres
usar otra carpeta, cambia `APP_DIR` en los dos.

Si clonas el repositorio en Windows, los scripts tienen que conservar los finales de
línea LF o el Kindle no los ejecuta. El `.gitattributes` ya lo fuerza.

### Qué hace el lanzador

`MTGLife.sh` hace cuatro cosas cada vez que lo abres:

1. Registra la app en `/var/local/appreg.db` con el id `com.local.mtglife`, para que
   el gestor de aplicaciones del Kindle sepa abrirla con `mesquite`, su motor de
   aplicaciones web.
2. Cierra la instancia anterior y borra su caché, de modo que siempre carga la
   última versión de los archivos.
3. Arranca la app.
4. Lanza `fullscreen.sh` en segundo plano para quitar las barras del sistema.

### Actualizar

Sustituye los archivos de `/mnt/us/mtglife` por los de `app/` (o vuelve a ejecutar
`deploy.ps1`) y abre la app otra vez. Como el lanzador
borra la caché, no hace falta reiniciar nada. La pantalla de arranque muestra el
número de versión (`MTG Life v27…`), útil para confirmar que ha cargado
la nueva.

### Desinstalar

Borra la carpeta `mtglife` y `documents/MTGLife.sh`. Para quitar también el registro,
desde una terminal en el Kindle (kterm o SSH):

```sh
sqlite3 /var/local/appreg.db "DELETE FROM properties WHERE handlerId='com.local.mtglife'; DELETE FROM handlerIds WHERE handlerId='com.local.mtglife';"
```

## Pantalla completa

Las aplicaciones web del Kindle se abren con la barra de título y la de búsqueda
encima, y `mesquite` no ofrece ninguna opción para quitarlas. En un contador de
vidas esas barras se comen justo el borde donde se sienta alguien.

El truco está en el gestor de ventanas del Kindle, que decide qué barras pintar
leyendo unas marcas en el título de cada ventana:

```
L:A_N:application_PC:TS_ID:com.local.mtglife     barra de título y búsqueda
L:A_N:application_PC:N_ID:com.local.mtglife      sin barras
```

`xtitle.lua` se conecta al servidor X del Kindle, busca la ventana de la app y cambia
`PC:TS` por `PC:N`. Como `mesquite` restaura el título original de vez en cuando, lo
comprueba cada segundo y medio y lo vuelve a cambiar. Termina solo cuando se cierra
la ventana.

### Por qué hace falta KOReader

El Kindle no trae ninguna herramienta para cambiar propiedades de ventanas
(`xprop`, `xdotool`…) ni un intérprete con el que escribirla. Compilar un binario
propio obligaría a montar una cadena de compilación cruzada para ARM hard-float.

KOReader ya incluye un `luajit` compilado para el Kindle, así que `xtitle.lua` lo
aprovecha: habla el protocolo X11 a mano por el socket `/tmp/.X11-unix/X0`, sin
ninguna librería. KOReader solo tiene que estar instalado, no abierto; lo único que
se usa de él es el ejecutable `/mnt/us/koreader/luajit`.

### Si no se quitan las barras

`fullscreen.sh` deja un registro en `/mnt/us/mtglife/wm.log` en cada arranque. Una
ejecución correcta se ve así:

```
12:38:47 conectado a X, raíz 0x51
12:38:48 ventana: L:A_N:application_PC:TS_ID:com.local.mtglife
12:38:48 renombrada -> L:A_N:application_PC:N_ID:com.local.mtglife
```

| En el registro | Qué pasa |
| --- | --- |
| `no encuentro /mnt/us/koreader/luajit` | KOReader no está instalado, o está en otra carpeta. |
| `no se pudo conectar a /tmp/.X11-unix/X0` | El servidor X no acepta la conexión. |
| `no apareció la ventana` | La app no llegó a abrirse en 30 segundos. |
| El archivo no existe | `fullscreen.sh` no se ha ejecutado: revisa que esté en `/mnt/us/mtglife`. |

## Desarrollo

El navegador del Kindle es un WebKit 533, de 2010. Eso marca todo el código:

- JavaScript ES5 puro: sin `let`/`const`, funciones flecha ni plantillas.
- CSS sin flexbox, sin variables y sin `vh`/`vw`. Todo se coloca con posiciones
  absolutas calculadas en JavaScript a partir del tamaño de la pantalla.
- Solo blanco, negro y grises, y nada de animaciones: es tinta electrónica.
- Los iconos van incrustados en `script.js` como PNG en base64.
- `index.html` pinta en pantalla cualquier error de JavaScript, porque si no el
  Kindle se queda en blanco sin dar pistas.

Para probar sin Kindle, `script.js` funciona en cualquier navegador moderno: si
existe `window.MTG_PREVIEW` antes de cargarlo, usa ese objeto en lugar de las APIs
del Kindle. `tools/build_preview.ps1` aprovecha eso para generar
`preview/contador-mtg.html`, una sola página con la app dentro de un Kindle simulado:

```powershell
.\tools\build_preview.ps1
```

### Estructura

| Ruta | Para qué |
| --- | --- |
| `app/` | Lo que se copia al Kindle, en `/mnt/us/mtglife`. |
| `app/config.xml` | Manifiesto del widget: permisos, gestos y almacenamiento. |
| `app/index.html` | Página de arranque. |
| `app/script.js` | Toda la aplicación. |
| `app/style.css` | Estilos. |
| `app/fullscreen.sh` | Ejecuta `xtitle.lua` con el `luajit` de KOReader. |
| `app/xtitle.lua` | Quita las barras del sistema cambiando el título de la ventana. |
| `MTGLife.sh` | Lanzador. Va en `documents`; registra, abre la app y lanza la pantalla completa. |
| `tools/deploy.ps1` | Copia `app/` y el lanzador a un Kindle conectado por USB. |
| `tools/build_preview.ps1` | Genera la vista previa a partir de `tools/preview_template.html`. |
| `tools/*.png` | Imágenes originales de los iconos incrustados en `script.js` y del icono del lanzador. |
| `docs/screenshots/` | Las imágenes de los README, en inglés (`en/`) y en español (`es/`). |

## Licencia

[MIT](LICENSE).
