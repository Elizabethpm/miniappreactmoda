# Despliegue de ModaMedidas

## API Express

Publica el directorio server como un servicio Node.js. Usa npm ci para instalar las dependencias y npm start para iniciar. Configura MONGODB_URI y JWT_SECRET como secretos del servicio. Usa el puerto asignado por el proveedor y verifica GET /health. Confirma que el dominio del frontend esté permitido por CORS.

La API guarda los archivos subidos en uploads/ dentro del directorio de trabajo. Usa almacenamiento persistente y copia los archivos existentes antes de cambiar de proveedor.

## Frontend

Configura VITE_API_URL con la URL HTTPS del nuevo backend y vuelve a desplegar. Consulta VERCEL_SETUP.md.

## Render

Importa el repositorio en Render como Blueprint. El archivo render.yaml define la API con el plan Starter y un disco persistente de 1 GB. Introduce MONGODB_URI y JWT_SECRET desde el panel de Render y autoriza las IP de salida del servicio en Atlas.

Copia los archivos existentes al disco de Render antes del cambio. Verifica /health y comprueba los registros de arranque. Después actualiza VITE_API_URL en Vercel y reconstruye el frontend. Prueba login, lectura de datos y subida de imágenes antes de apagar el servicio anterior.
