# Cierre técnico del Sprint 6

TS-12 · S6-C08. Esta guía reúne el arranque local y las comprobaciones sobre la versión pública de Estudiemos. Los resultados de esas comprobaciones se registran en el Documento Único de Evidencias (DUE) junto con la versión que se usará en la demo.

## Servicios y documentación

Los enlaces de la tabla corresponden a los despliegues registrados en el proyecto. Confirma que cada uno corresponda al despliegue final antes de copiarlos al DUE.

| Servicio | Aplicación o salud | Contrato | Repositorio |
|---|---|---|---|
| FrontEnd · Vercel | [Aplicación](https://front-end-jade-beta.vercel.app/) | | [README de FrontEnd](https://github.com/miniproyecto-2PI/FrontEnd/blob/main/README.md) |
| Backend API · Render con Docker | [API](https://api-backend-uqpy.onrender.com/) · [Salud](https://api-backend-uqpy.onrender.com/api/health) | [Swagger](https://api-backend-uqpy.onrender.com/api/docs/) · [OpenAPI JSON](https://api-backend-uqpy.onrender.com/api/docs.json) | [README de BackEnd](../README.md) · [Dockerfile](../Dockerfile) |
| Backend Realtime · Render con Docker | [Realtime](https://backend-realtime-xumm.onrender.com/) · [Salud](https://backend-realtime-xumm.onrender.com/health) | [Swagger](https://backend-realtime-xumm.onrender.com/api/docs/) · [OpenAPI JSON](https://backend-realtime-xumm.onrender.com/api/docs.json) · [Catálogo Socket.IO y WebRTC](https://github.com/miniproyecto-2PI/backend-realtime/blob/main/docs/EVENTOS_TIEMPO_REAL.md) | [README de Realtime](https://github.com/miniproyecto-2PI/backend-realtime/blob/main/README.md) · [Dockerfile](https://github.com/miniproyecto-2PI/backend-realtime/blob/main/Dockerfile) |

## Arranque local con Docker Compose

1. Clona los repositorios como carpetas hermanas llamadas `BackEnd`, `backend-realtime` y `FrontEnd`. Usa las revisiones que se van a evaluar.
2. Copia `BackEnd/.env.example` a `BackEnd/.env`. En `FIREBASE_SERVICE_ACCOUNT_PATH` configura la ruta absoluta a la cuenta de servicio de Firebase guardada fuera de los repositorios. Completa `FIREBASE_WEB_API_KEY` para probar el login y configura Google y Cloudinary según los flujos que se van a probar. El [Compose](../docker-compose.yml) monta la cuenta de servicio para ambos backends.
3. En `backend-realtime/.env`, configura STUN y TURN si vas a probar llamadas entre redes distintas. Para Docker local las direcciones de la API y Realtime ya se pasan al build del frontend. Si ejecutas el frontend fuera de Compose, configura sus URLs públicas de desarrollo según su README.
4. Desde `BackEnd`, valida la configuración y levanta los servicios.

```sh
docker compose config --quiet
docker compose up --build -d
docker compose ps
curl -fsS http://localhost:3000/api/health
curl -fsS http://localhost:4000/health
```

La interfaz queda en `http://localhost:8080`. Abre `/api/docs/` en los puertos 3000 y 4000. En la respuesta de la API comprueba también `database.status`. Un HTTP 200 en salud confirma que el proceso responde, y una lectura de `GET /api/archetype/data` comprueba el acceso a Firestore. Para bajar el entorno, ejecuta `docker compose down`.

## Despliegue y validación de la entrega

1. Registra en el DUE el SHA que se desplegará en cada servicio. Verifica que estén integrados los cambios del Sprint 6 antes de publicar. Los backends usan sus Dockerfiles en Render y el frontend se publica en Vercel.
2. En Render, configura `CORS_ORIGIN` con el origen HTTPS del frontend en ambos backends y usa el mismo proyecto de Firebase para los dos. Revisa la configuración de Google y Cloudinary en la API y la de ICE en Realtime. En Vercel, el FE Lead verifica `VITE_API_URL=https://api-backend-uqpy.onrender.com/api/archetype/data` y `VITE_REALTIME_URL=https://backend-realtime-xumm.onrender.com`, sustituyendo los dominios si cambiaron.
3. Abre las URLs públicas de la tabla. Comprueba ambos endpoints de salud, el acceso a Firestore y ambos Swagger. Contrasta el OpenAPI de la API con las rutas de autenticación, perfil, salas e historial. En Realtime revisa que Swagger enlace al catálogo de Socket.IO y WebRTC y que los dos documenten `TOO_MANY_REQUESTS`.
4. Desde dos dispositivos con cuentas de prueba, inicia sesión, crea una sala, entra desde el segundo dispositivo, intercambia mensajes, recarga para consultar el historial e inicia una llamada. Comprueba micrófono, cámara y pantalla compartida. Revisa la consola del navegador y los logs de ambos servicios en Render durante el recorrido.
5. Registra la fecha de corte acordada con Coordinación y conserva la versión validada para la demo. La sustentación se hace con las URLs públicas.

## Registro para el DUE y el informe final

| Evidencia | Qué registrar | Estado |
|---|---|---|
| Versiones y URLs públicas | Fecha de corte, SHA y URL del despliegue para cada servicio. Enlaces a los dos Swagger y al OpenAPI JSON | Pendiente de validar en los despliegues finales |
| Documentación | Enlaces a los tres README, al catálogo de eventos, a los Dockerfiles y a este Compose | Pendiente de enlazar las versiones integradas |
| Arranque local | Resultado de `docker compose ps` con los tres servicios y respuesta de los dos endpoints de salud | Pendiente de ejecutar con la versión final |
| Recorrido público | Enlace al video o las capturas, fecha de ejecución, flujos probados y resultado de la revisión de consola y logs | Pendiente de ejecutar con el equipo |

Para el informe final, comparte con Coordinación el alcance técnico de la versión, los SHA desplegados, los resultados de las comprobaciones y los enlaces a las evidencias. Registra cualquier incidencia abierta junto con su impacto en la demo.
