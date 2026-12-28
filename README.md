# Barberías

Sistema para administrar barberías: citas, caja, inventario, clientes, comisiones y suscripciones de cada negocio.

## Estructura

```
bd/        Esquema de MySQL (barberias.sql) y diagrama (Schema_Barberias.schemaxml)
server/    API en Node.js + Express
client/    Interfaz en React + Vite
modulos_sistema_barberias.xlsx   Mapa de módulos y etapas del producto
```

## Requisitos

- Node.js 20.12 o superior
- MySQL 8.0.16 o superior

## 1. Base de datos

Ejecuta el script completo una sola vez. Crea la base `barberias`, sus tablas, vistas, procedimientos, triggers y los planes iniciales.

```bash
mysql -u root -p < bd/barberias.sql
```

## 2. Servidor

```bash
cd server
cp .env.example .env    # en Windows: copy .env.example .env
# edita .env con tus datos de MySQL
npm install
npm run dev             # desarrollo, con recarga automática
```

Para producción:

```bash
npm start
```

Al arrancar, la consola confirma si la conexión a MySQL funcionó. Prueba la API en `http://localhost:3000/salud`.

## 2.1 Crear la primera cuenta

La API no tiene registro público. Crea la barbería y su dueño con el script (desde la carpeta `server`):

```bash
node scripts/crear-negocio.js --correo dueno@ejemplo.com --clave "una-clave-de-10-o-mas" \
     --nombre "Tu Nombre" --negocio "Tres Lobos" --slug tres-lobos --plan Plus
```

La contraseña se guarda solo como hash (scrypt).

## 3. Cliente

```bash
cd client
npm install
npm run dev
```

Abre `http://localhost:5173`. Ese puerto debe estar incluido en `ORIGENES` del archivo `.env` del servidor.

## Reglas al programar sobre la base

Están documentadas al inicio de `bd/barberias.sql`. Resumen:

1. Toda consulta de una barbería debe filtrar por `negocio_id`. El valor sale de la sesión del usuario, nunca de la pantalla.
2. Las fechas con hora se guardan en UTC y se convierten a la zona del negocio al mostrarlas.
3. Contraseñas y tokens se guardan solo como hash. Los números de tarjeta nunca se guardan.
4. Cada petición debe ejecutar `SET @app_usuario_id = <id del usuario>` para que la bitácora sepa quién hizo el cambio.
