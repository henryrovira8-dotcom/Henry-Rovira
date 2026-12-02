# H.G. Travel & Tours Panamá — Guía de Administración y Propiedad

## 1. Acceso al Panel Administrativo
1. Ingrese al sitio web y haga clic en **Acceso Administrativo** en el pie de página (o navegue a `/#admin`).
2. En el primer ingreso, el sistema mostrará el formulario **Configuración Inicial del Propietario** para crear su usuario y contraseña privada (almacenada cifrada con `scrypt` en SQLite).
3. Opcionalmente, puede configurar `ADMIN_PASSCODE` en las variables de entorno del servidor (`.env`) como clave maestra adicional.

## 2. Base de Datos y Respaldos
- Motor: **SQLite** persistente en `/data/hgtravel.db`.
- Fotografías subidas desde el panel: `/data/uploads/`.
- Desde **Estadísticas y Reportes -> Respaldo DB**, puede descargar en cualquier momento una copia completa en JSON de hoteles, destinos, tours, tarifas, reservas, clientes y configuración.
- También puede exportar reportes inmediatos en **Excel (.xlsx)** y **PDF (.pdf)**.

## 3. Conectar Dominio Propio (`hgtraveltourspanama.com`)
1. Despliegue el repositorio completo en cualquier servidor Node.js v22+ (VPS, Cloud Run, Railway, Render o servidor propio).
2. Ejecute:
   ```bash
   npm install
   npm run build
   npm start
   ```
3. Apunte el registro `A` o `CNAME` de `hgtraveltourspanama.com` hacia su servidor con certificado SSL (HTTPS).
4. Configure las variables opcionales en `.env` (basadas en `.env.example`):
   - `APP_URL=https://hgtraveltourspanama.com`
   - `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` para envío automático de confirmaciones por correo desde `henrygonz27@hotmail.com`.
5. En **Panel Administrativo -> Textos, Contacto y SEO**, ingrese su ID de Google Analytics (`G-...`) y el token de verificación de Google Search Console. El sitio genera automáticamente `/sitemap.xml` y `/robots.txt`.
