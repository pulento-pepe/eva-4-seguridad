<?php
/**
 * Tienda Aurora · Configuración de ejemplo
 *
 * Copiar en el servidor FUERA del directorio publicado:
 *   sudo install -d -m 750 -o root -g www-data /etc/tienda
 *   sudo install -m 640 -o root -g www-data config.sample.php /etc/tienda/config.php
 *   sudo nano /etc/tienda/config.php
 *
 * Luego completar la contraseña real del usuario tienda05.
 * api.php busca primero /etc/tienda/config.php y, solo para pruebas
 * locales, un config.php junto a api.php. Ninguno se versiona.
 */

return [
    // bd-05 en la subred privada 10.0.6.0/24
    'host' => getenv('TIENDA_DB_HOST') ?: '10.0.6.122',
    'port' => (int)(getenv('TIENDA_DB_PORT') ?: 3306),
    'name' => getenv('TIENDA_DB_NAME') ?: 'ti3062_05',

    // Usuario exclusivo con host 10.0.5.181 (web-05).
    // Sin privilegios ALL y sin comodín %.
    'user' => getenv('TIENDA_DB_USER') ?: 'tienda05',
    'pass' => getenv('TIENDA_DB_PASS') ?: 'CAMBIAR_CLAVE_SEGURA',
];
