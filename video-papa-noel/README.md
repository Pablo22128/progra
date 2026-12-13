# Saludo de Papá Noel personalizado

Aplicación web (un solo archivo, sin instalar nada) que genera un video de ~22 segundos
con un saludo de Papá Noel para el nombre del niño o niña que ingreses, y lo exporta.

## Cómo usarla

1. Abrí `index.html` en Chrome, Edge, Safari o Firefox (doble clic alcanza).
2. Escribí el nombre, elegí “Querido/Querida” y, si querés, cambiá el mensaje
   (usá `{nombre}` para insertar el nombre) y la firma.
3. Elegí la **voz de Papá Noel** (ver abajo). Por defecto es la automática, que dice el nombre.
4. Tocá **▶ Vista previa** para verlo con música.
5. Tocá **🎬 Generar video**, esperá (entre 22 y 35 s) sin cambiar de pestaña y luego **⬇ Descargar video**.

## Voz de Papá Noel

- **Mi voz de ElevenLabs:** Papá Noel habla con tu propia voz de ElevenLabs. Cargás tu
  API key (con permiso de *Text to Speech*) y el ID de la voz (*Voices → My Voices → Copy voice ID*).
  Se guardan solo en tu navegador. Cada video usa unos 200 caracteres de tus créditos.
  Funciona abriendo `index.html` en Chrome o Edge (no en la vista de Claude).
- **Automática gratuita:** una voz grave generada en el navegador que dice
  “¡Jo, jo, jo!”, “¡Hola, querida *Nombre*!”, el mensaje y “¡Feliz Navidad, *Nombre*!”.
  El video se alarga solo si el mensaje es largo, y Papá Noel mueve la boca mientras habla.
  Usa el modelo libre [Piper](https://github.com/rhasspy/piper) `es_MX-ald-medium`
  (voz masculina latinoamericana) con un efecto más grave y un poco de eco.
  La primera vez descarga unos 80 MB.
- **Grabada o subida por vos:** grabás con el micrófono o subís un audio (hasta 12 s).
- **Sin voz:** solo texto y música.

### Archivos de la voz

Si abrís `index.html` con doble clic, la voz se descarga de internet (jsDelivr y Hugging Face).
Para tenerla sin depender de esos sitios, corré `./preparar-voz.sh`: baja todo a la carpeta
`voz/` (no se sube a git). En ese caso abrí la app desde un servidor web, por ejemplo
`python3 -m http.server 8000` y `http://localhost:8000`.

## Varios nombres de una vez

En el recuadro **“Varios nombres de una vez”** escribí un nombre por renglón
(hasta 50 por tanda). Para indicar el trato agregá `, niña` o `, niño`;
si no, se usa el trato elegido arriba:

```
Sofía, niña
Tomás, niño
Valentina
```

Tocá **🎬 Generar todos**: los videos se graban uno tras otro (unos 30 s cada uno con la voz automática).
Cada uno se puede bajar por separado o todos juntos con **⬇ Descargar todos (.zip)**.
Si el mismo nombre aparece dos veces, el segundo archivo termina en `-2`.
Con la voz automática, Papá Noel dice el nombre de cada uno. El mensaje, la firma y la
música son los mismos para todos; si usás una voz grabada, no debería decir un nombre.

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
(solo se descargan las tipografías y, si no está la carpeta `voz/`, los archivos de la voz).

## Ejemplo

`ejemplo-valentina.mp4` es un video generado con la app (voz automática, nombre “Valentina”).
