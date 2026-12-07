#!/usr/bin/env bash
# ============================================================
#  Tienda Aurora · despliegue en web-05
#  TI3062-05 · Ubuntu Server 22.04/24.04
#
#  Uso (desde la carpeta tienda/ del repositorio):
#    chmod +x deploy.sh
#    sudo ./deploy.sh
#
#  Requisitos: web-05 con salida a Internet y el repositorio copiado.
#  No contiene credenciales: la contraseña se completa en
#  /etc/tienda/config.php después de la primera ejecución.
# ============================================================
set -euo pipefail

if [[ $EUID -ne 0 ]]; then
  echo "Ejecute con sudo: sudo ./deploy.sh" >&2
  exit 1
fi

SRC="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
DEST="/var/www/tienda"
CONF_DIR="/etc/tienda"
CONF="$CONF_DIR/config.php"

echo "==> Instalando Apache, PHP y extensión MySQL"
export DEBIAN_FRONTEND=noninteractive
apt-get update -qq
apt-get install -y -qq apache2 php libapache2-mod-php php-mysql >/dev/null
a2enmod headers >/dev/null
a2enmod rewrite >/dev/null

echo "==> Publicando archivos en $DEST"
install -d -m 755 "$DEST"
install -m 644 "$SRC/index.html" "$DEST/index.html"
install -m 644 "$SRC/api.php"    "$DEST/api.php"
chown -R root:www-data "$DEST"
find "$DEST" -type d -exec chmod 755 {} \;
find "$DEST" -type f -exec chmod 644 {} \;

echo "==> Configuración de credenciales en $CONF_DIR"
install -d -m 750 -o root -g www-data "$CONF_DIR"
if [[ ! -f "$CONF" ]]; then
  install -m 640 -o root -g www-data "$SRC/config.sample.php" "$CONF"
  echo "   Creado $CONF (modo 640)."
  echo "   IMPORTANTE: edite la contraseña real de tienda05 antes de probar:"
  echo "     sudo nano $CONF"
else
  echo "   $CONF ya existe; no se sobrescribe."
fi

echo "==> Endureciendo Apache"
cat > /etc/apache2/conf-available/tienda-aurora.conf <<'APACHE'
ServerTokens Prod
ServerSignature Off
TraceEnable Off
Header always set X-Content-Type-Options "nosniff"
Header always set X-Frame-Options "DENY"
Header always set Referrer-Policy "no-referrer"
Header always set Permissions-Policy "geolocation=(), microphone=(), camera=()"
<Directory /var/www/tienda>
    Options -Indexes +FollowSymLinks
    AllowOverride None
    Require all granted
</Directory>
APACHE
a2enconf tienda-aurora >/dev/null

cat > /etc/apache2/sites-available/tienda-aurora.conf <<'VHOST'
<VirtualHost *:80>
    ServerAdmin admin@ti3062-05.local
    DocumentRoot /var/www/tienda
    ErrorLog ${APACHE_LOG_DIR}/tienda-error.log
    CustomLog ${APACHE_LOG_DIR}/tienda-access.log combined
</VirtualHost>
VHOST
a2ensite tienda-aurora >/dev/null
a2dissite 000-default >/dev/null 2>&1 || true

apache2ctl configtest
systemctl enable --now apache2
systemctl reload apache2

echo
echo "==> Despliegue base completado."
if grep -q 'CAMBIAR_CLAVE_SEGURA' "$CONF" 2>/dev/null; then
  echo "PENDIENTE: reemplace CAMBIAR_CLAVE_SEGURA en $CONF"
fi
echo "Prueba local:  curl -s http://localhost/api.php?action=health"
echo "Prueba externa: http://<ELASTIC_IP>/"
