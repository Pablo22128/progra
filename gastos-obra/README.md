# Gastos de Obra

App web (funciona en el celular) para registrar los gastos de una obra en dos secciones separadas:

- **🧱 Materiales**: descripción, monto, fecha, forma de pago (efectivo, transferencia, débito, crédito, Mercado Pago, cheque, cuenta corriente) y proveedor.
- **👷 Albañil**: nombre, concepto (semana, adelanto, saldo…), monto, fecha y forma de pago (efectivo o transferencia).
- **📊 Resumen**: totales por sección, por forma de pago, por albañil y por proveedor, con filtro por mes. Exporta a CSV (Excel) y permite hacer o restaurar copias de seguridad.

## Cómo se carga un gasto

1. Escribí el gasto en el cuadro de texto **o tocá 🎤 y dictalo**.
   Ejemplos: `10 bolsas de cemento 85 mil en efectivo en corralón Pérez`, `pago semana a Juan 150 mil por transferencia`.
2. La app completa sola el monto, la forma de pago, la fecha (entiende "ayer" o "15/11") y el proveedor o el albañil.
3. Revisá los campos y tocá **Registrar** (o Enter en el cuadro de texto).

Cada registro se puede editar ✏️ o borrar 🗑️.

## Cómo usarla

Abrí `index.html` en el navegador. Para dictar con el botón 🎤 usá **Chrome** (Android o PC) o Safari en iPhone; en otros navegadores podés usar el micrófono del teclado del celular.

Para tenerla como app en el celular, publicala con https (por ejemplo GitHub Pages) y elegí "Agregar a la pantalla de inicio". Así también funciona sin conexión.

Los datos se guardan **en el dispositivo** (en el navegador). Usá "Descargar copia de seguridad" de vez en cuando para no perderlos.

## Versión para celular (publicada en claude.ai)

La carpeta `movil/` tiene la versión que se publica como página en claude.ai, con los datos guardados en la nube de tu cuenta, así que los ves desde cualquier dispositivo.
`gastos-obra.html` se arma uniendo las partes:

```
cd gastos-obra/movil
{ cat head.html; echo '<script>'; cat ../parser.js; echo '</script>'; echo '<script>'; cat app.js; echo '</script>'; } > gastos-obra.html
```
