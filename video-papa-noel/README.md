# Saludo de Papá Noel personalizado

Aplicación web (un solo archivo, sin instalar nada) que genera un video de ~22 segundos
con un saludo de Papá Noel para el nombre del niño o niña que ingreses, y lo exporta.

## Cómo usarla

1. Abrí `index.html` en Chrome, Edge, Safari o Firefox (doble clic alcanza).
2. Escribí el nombre, elegí “Querido/Querida” y, si querés, cambiá el mensaje
   (usá `{nombre}` para insertar el nombre) y la firma.
3. Opcional: grabá la voz de Papá Noel con el micrófono o subí un audio (hasta 12 s).
4. Tocá **▶ Vista previa** para verlo con música.
5. Tocá **🎬 Generar video**, esperá ~22 s sin cambiar de pestaña y luego **⬇ Descargar video**.

## Varios nombres de una vez

En el recuadro **“Varios nombres de una vez”** escribí un nombre por renglón
(hasta 50 por tanda). Para indicar el trato agregá `, niña` o `, niño`;
si no, se usa el trato elegido arriba:

```
Sofía, niña
Tomás, niño
Valentina
```

Tocá **🎬 Generar todos**: los videos se graban uno tras otro (~23 s cada uno).
Cada uno se puede bajar por separado o todos juntos con **⬇ Descargar todos (.zip)**.
Si el mismo nombre aparece dos veces, el segundo archivo termina en `-2`.
El mensaje, la firma, la música y la voz grabada son los mismos para todos,
así que la voz no debería decir un nombre en particular.

## Qué tiene el video

- Intro: “Un mensaje especial desde el Polo Norte para *Nombre*”, con un trineo cruzando el cielo.
- Papá Noel animado (saluda, se ríe, habla) con globos de diálogo:
  “¡Jo, jo, jo!” → “¡Hola, querida *Nombre*!” → mensaje personalizado.
- Final: el trineo con renos cruza el cielo y aparece “¡Feliz Navidad, *Nombre*!” en dorado.
- Música: *Jingle Bells* (dominio público) sintetizada en el navegador, con cascabeles.
- Nieve, estrellas, luna, casitas y pinos con luces.

## Formato de exportación

- Chrome/Edge recientes y Safari: **MP4 (H.264 + AAC)**, ideal para WhatsApp.
- Otros navegadores: **WebM**.
- Resolución 1280×720, 30 fps.

Todo se procesa en el navegador; no se envía ningún dato a internet
(solo se descargan las tipografías de Google Fonts, si hay conexión).
