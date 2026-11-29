# Sprint 4: integración y verificación

## Servicios

- [Frontend en Vercel](https://front-end-jade-beta.vercel.app/)
- [API en Render y Swagger](https://api-backend-uqpy.onrender.com/api/docs/)
- [Realtime en Render y Swagger](https://backend-realtime-xumm.onrender.com/api/docs/)

El frontend conserva Firebase Auth para la sesión. No lee ni escribe Firestore: las
operaciones de datos pasan por la API REST o por Socket.IO autenticado. En WebRTC
el navegador transmite los medios a otro navegador o al relay TURN; Render solo
retransmite señalización.

## Configuración previa a publicar

1. En Realtime, definir `CORS_ORIGIN` con el origen HTTPS exacto de Vercel y mantener
   las credenciales de Firebase Admin solo en Render. Configurar `ICE_STUN_URLS`,
   `ICE_TURN_URLS` e `ICE_TURN_SECRET` si se usa coturn. No subir el secreto TURN ni
   copiarlo a variables `VITE_*`.
2. Integrar TS-03 → US-09 → US-12 en Realtime y confirmar que el Swagger
   publicado muestra el contrato del sprint. No cambiar Firestore ni la API REST.
3. Compartir el contrato de Realtime con el equipo de FrontEnd para que integre
   la señalización, el manejo de medios y la cuadrícula en su propia entrega.
   Las variables de Vercel y su despliegue no son cambios de esta entrega BE.

## Compose de integración

Cloná `BackEnd`, `backend-realtime` y `FrontEnd` como carpetas hermanas. Desde
`BackEnd`:

```sh
docker compose -f docker-compose.yml config --quiet
docker compose -f docker-compose.yml up --build
```

Se inicia la API en 3000, Realtime en 4000 y FrontEnd en 8080. Colocá
las credenciales de servidor en el `.env` de cada backend y los valores públicos
de Firebase web en el entorno de Compose si el flujo de autenticación los requiere.
No pongas credenciales de servidor entre los argumentos de compilación del frontend.
Compose es para reproducibilidad local; la sustentación usa los enlaces HTTPS.

## Evidencia integral de QA (después de la integración de FrontEnd)

- Tres dispositivos (idealmente Wi-Fi y datos móviles), tres cuentas distintas como
  mínimo, mismo ID: grabar audio, video, pantalla, entradas y salidas fuera de orden.
- Capturar las composiciones 1, 2, 3–4 y 5–6 en escritorio y móvil. Verificar límite:
  un séptimo socket no entra; puede reintentar cuando se libera un lugar.
- Mostrar NVDA leyendo la tarjeta y anunciando entradas y salidas también en la
  pestaña Chat. Silenciar a otra persona solo en el dispositivo que acciona el control.
- Denegar permisos y comprobar que el chat sigue disponible; repetir sin cámara.
- Salir y cerrar la pestaña: desaparece la otra tarjeta y se detienen las pistas.
- Capturar el par de candidatos seleccionado en `chrome://webrtc-internals` y
  verificar un par `relay` en redes restrictivas. Revisar consola y logs de Render.
