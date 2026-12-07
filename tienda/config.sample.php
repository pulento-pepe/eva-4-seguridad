<?php
/**
 * Tienda Aurora · Configuración de ejemplo
 *
 * Copiar en el servidor como config.php:
 *   sudo cp config.sample.php config.php
 *   sudo chown www-data:www-data config.php
 *   sudo chmod 640 config.php
 *
 * Luego completar la contraseña real del usuario tienda05.
 * config.php está excluido del repositorio mediante .gitignore.
 */

return [
    // bd-05 en la subred privada 10.0.6.0/24
    'host' => getenv('TIENDA_DB_HOST') ?: '10.0.6.10',
    'port' => (int)(getenv('TIENDA_DB_PORT') ?: 3306),
    'name' => getenv('TIENDA_DB_NAME') ?: 'ti3062_05',

    // Usuario exclusivo con host 10.0.5.10 (web-05).
    // Sin privilegios ALL y sin comodín %.
    'user' => getenv('TIENDA_DB_USER') ?: 'tienda05',
    'pass' => getenv('TIENDA_DB_PASS') ?: 'CAMBIAR_CLAVE_SEGURA',
];
