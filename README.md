# SafeRoute

Interfaz web de CivisTech para explorar el entorno, planificar y comparar recorridos, consultar alertas y preparar reportes.

## Ejecutar

Abre `index.html` en un navegador moderno. No requiere instalación, frameworks, API keys ni servicios de backend. También puede publicarse en GitHub Pages. Conserva los archivos y la carpeta `images` en el mismo directorio.

- `index.html`: Landing Page y secciones interactivas integradas.
- `styles.css`: estilos de la página original, componentes y adaptación responsive.
- `app.js`: datos de ejemplo, interacción, rutas, alertas, reportes y perfil local.
- `../../Desktop/UPC V/IHC/SafeRoute_Web_Integrada/safe-route/images`: recursos gráficos originales.
- `us-coverage.md`: correspondencia con las historias seleccionadas para el Sprint 2 y alcance de verificación.

## Recorrido de uso

1. Desde el encabezado o los botones del hero, explora el mapa o abre el planificador.
2. Selecciona un punto de partida y un destino. Puedes buscarlos por nombre o calle, o elegir un punto del mapa.
3. Busca rutas, compara alternativas y selecciona una.
4. Inicia el recorrido, avanza por los tramos, revisa las alertas y recalcula si es necesario. Finaliza para ver el resumen.
5. Consulta alertas, prepara un reporte y revisa los datos antes de confirmarlo. El aviso de error es independiente de un reporte de incidente.
6. En Perfil puedes configurar un alias, un contacto ficticio y permitir mostrar una posición de ejemplo. No ingreses datos o contraseñas reales.

## Datos y alcance

El mapa esquemático, ubicaciones, alertas, tiempos y riesgos se generan con datos de ejemplo. Los cálculos se realizan sobre una cuadrícula local, no sobre la red vial de Lima. La navegación es una interacción por tramos; no usa GPS. Los reportes, avisos y perfiles se conservan en memoria durante la visita; no se envían a un servidor. El SOS permite revisar y confirmar acciones previstas, pero no llama al 105 ni envía mensajes. No usar la página para tomar decisiones de seguridad o emergencias reales.

El acceso local no constituye autenticación segura, recuperación de cuenta por correo ni gestión de identidad. No almacena datos tras recargar la página. Las funciones accesorias de perfil no forman parte del cómputo de las 30 historias core.

## Convenciones de código

HTML semántico, clases CSS y archivos en `kebab-case`, variables y funciones JavaScript en `camelCase`, constantes en `UPPER_SNAKE_CASE`, nombres descriptivos en inglés, atributos `data-*`, eventos mediante `addEventListener` y contenido dinámico mediante `textContent` y nodos DOM. Los textos de interfaz se mantienen en español.
