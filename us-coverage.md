# Correspondencia de historias core

Selección basada en el Sprint 2 de `CivisTech_SafeRoute_Fase1_50US.docx`. Las historias US-28 a US-32, US-45 a US-48 ya no se contabilizan. Las siguientes 30 son las historias con comportamiento incorporado en la interfaz. La existencia de una interacción no equivale por sí sola a la aprobación de todos los escenarios de aceptación.

| US | Interacción incorporada | Cómo comprobarla |
|---|---|---|
| US-06 | Mapa local accesible sin permisos | Abrir Mapa y rutas sin configurar perfil. |
| US-40 | Posición disponible o no disponible | Pulsar Mi ubicación, autorizar posición de ejemplo desde Perfil y volver a solicitarla. |
| US-16 | Clasificación de zonas | Activar/desactivar Riesgo; revisar leyenda y zona sin datos. |
| US-17 | Intensidad de reportes | Activar Mapa de calor; actualizar alertas hasta el estado sin registros. |
| US-19 | Puntos de apoyo | Activar la capa y seleccionar Parque Central o Plaza del Barrio; comparar disponibilidad. |
| US-20 | Detalle de zona | Seleccionar un punto numerado o su nombre bajo el mapa. |
| US-56 | Vigencia de los datos | Consultar Parque Central, Estación Norte y Centro vecinal (vigente, desactualizada y desconocida). |
| US-07 | Buscar destino | Escribir Biblioteca, Av. Principal o un término inexistente. |
| US-08 | Selección de destino | Elegir un resultado o un punto del mapa y pulsar Usar como destino. |
| US-09 | Selección de origen | Seleccionar en la lista o Usar como origen en el mapa. |
| US-10 | Cálculo de alternativas | Buscar rutas para puntos distintos; comprobar rechazo de puntos iguales. |
| US-11 | Alternativa de menor riesgo estimado | Elegir Parque Central y Estación Norte; consultar fundamentos o probar Centro vecinal para datos insuficientes. |
| US-12 | Comparación | Pulsar Comparar y revisar los cinco indicadores. |
| US-13 | Tiempo estimado | Consultar minutos de una ruta y comprobar actualización al recalcular. |
| US-14 | Distancia | Consultar kilómetros de una ruta y comprobar actualización al recalcular. |
| US-15 | Nivel de riesgo | Revisar etiquetas textuales, iconos y colores, incluida la clasificación desconocida. |
| US-18 | Iluminación | Consultar el porcentaje de tramos de iluminación alta o el indicador sin datos. |
| US-50 | Inicio de navegación | Elegir ruta y pulsar Iniciar recorrido. Sin selección el botón está desactivado. |
| US-41 | Seguimiento por tramos | Avanzar y consultar el punto de posición y progreso. |
| US-42 | Desvío | Cambiar posición a un punto fuera de la ruta y revisar el aviso. |
| US-43 | Recálculo | Recalcular desde la nueva posición; si no existe alternativa, se conserva el aviso. |
| US-58 | Finalización | Abrir Finalizar, cancelar y luego confirmar; revisar el resumen y la detención. |
| US-21 | Lista de alertas | Abrir Alertas y actualizar; la tercera actualización presenta estado vacío. |
| US-22 | Aviso de proximidad | Durante el recorrido, avanzar o actualizar alertas; revisar el mensaje cercano/no cercano. |
| US-23 | Detalle de alerta | Expandir un aviso; Aviso de seguridad muestra detalle no disponible. |
| US-24 | Riesgo en la ruta | Avanzar por el recorrido y recibir el aviso; conservar la ruta o recalcular. |
| US-26 | Borrador de incidente | Completar tipo, ubicación y descripción; revisar y editar sin perder datos. |
| US-27 | Confirmación del reporte | Confirmar el borrador y revisar el código local en el historial. |
| US-57 | Aviso de error | Seleccionar zona, tipo y descripción; comprobar registro pendiente de revisión. |
| US-51 | SOS | Abrir desde el botón fijo, revisar datos/contacto, cancelar o confirmar; verificar que no se realiza llamada ni envío. |

## Verificación realizada

Se ejecutó `node --check app.js`. En Chromium se comprobó la interacción principal de capas de riesgo/calor, selección de zonas y vigencia, búsqueda y selección de destino, cálculo de tres alternativas, comparación, inicio/avance/recálculo/finalización con confirmación, edición/registro de incidente, aviso de error, acceso a SOS y autorización de posición de ejemplo. Se verificó el menú responsive a 390 px y la ausencia de desbordamiento horizontal en esa prueba. Se renderizaron los recursos locales en el navegador de pruebas mediante carga del HTML, CSS y JavaScript; la navegación directa a archivos/localhost estaba bloqueada por el entorno de revisión.

## Limitaciones

- Los indicadores y rutas son locales, no existe una fuente externa de información real. Las condiciones sin datos de riesgo/iluminación sí se muestran; las rutas calculadas tienen tiempo y distancia definidos por la cuadrícula, por lo que no se ha demostrado un fallo de un proveedor de esos indicadores.
- El mapa es un SVG local, sin proveedor de mapas, GPS, ni un flujo real de reintento tras fallo de red.
- La alerta de proximidad y la advertencia de riesgo usan eventos de ejemplo; no llegan notificaciones de un servidor.
- El reporte se registra en memoria y no hay envío ni fallo de red real. El SOS no ejecuta acciones externas. El gesto Android de pulsación sostenida corresponde al prototipo móvil, no a esta interfaz web.
- El perfil, consentimiento de posición de ejemplo y contacto local son elementos de apoyo, no historias core adicionales acreditadas. La autenticación, recuperación y gestión de datos reales requieren backend.
- No se ejecutó el conjunto completo de escenarios Gherkin; corresponde completar las pruebas de aceptación y registrar evidencias antes de marcar todas las historias como Done.
