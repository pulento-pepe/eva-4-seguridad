# Tienda Aurora · Aplicación del caso

Aplicación web de pedidos artesanales del proyecto **TI3062-05**. Es distinta del sistema de gestión: aquí se insertan y listan pedidos reales desde MariaDB, tal como exige la pauta de Evaluación 4.

## Componentes

| Archivo | Función |
|---|---|
| `index.html` | Interfaz de una sola página: formulario, listado, filtros, métricas y gráfico. |
| `api.php` | API JSON con PDO y consultas preparadas. Calcula precio y total en el servidor. |
| `schema.sql` | Base `ti3062_05`, tablas relacionadas, vista de ventas y catálogo inicial. |
| `config.sample.php` | Plantilla de credenciales. Se copia como `/etc/tienda/config.php`. |
| `deploy.sh` | Instalación reproducible en `web-05` (Apache + PHP + archivos + permisos). |

## Modo demostración

Si `api.php` no responde, `index.html` activa automáticamente un modo de demostración persistido en `localStorage`. Permite probar la interfaz sin servidor, pero **la evaluación exige el modo API**: al desplegar en `web-05`, la insignia debe mostrar «API · MariaDB conectada».

## Despliegue en web-05 (resumen)

```bash
sudo apt update
sudo apt install -y apache2 php libapache2-mod-php php-mysql
sudo a2enmod headers
sudo install -d -m 755 /var/www/tienda
sudo cp index.html api.php /var/www/tienda/
sudo install -d -m 750 -o root -g www-data /etc/tienda
sudo install -m 640 -o root -g www-data config.sample.php /etc/tienda/config.php
sudo nano /etc/tienda/config.php          # contraseña real de tienda05
sudo chown -R root:www-data /var/www/tienda
sudo chmod 644 /var/www/tienda/*
sudo systemctl restart apache2
curl -s http://localhost/api.php?action=health | head
```

La guía completa, con VPC, Security Groups, endurecimiento y pruebas, está en [`../GUIA_AWS_ACADEMY.md`](../GUIA_AWS_ACADEMY.md).

## Seguridad aplicada

- Usuario `tienda05@10.0.5.181`, solo `SELECT, INSERT, UPDATE, DELETE` sobre `ti3062_05`; sin `ALL` y sin `%`.
- Credenciales fuera del código y fuera del repositorio (`/etc/tienda/config.php`, 640).
- PDO con `ATTR_EMULATE_PREPARES = false`; sin concatenación de valores en SQL.
- Validación en cliente y servidor; el precio nunca se confía al navegador.
- Stock descontado dentro de la misma transacción del pedido.
- Cabeceras `nosniff`, `DENY`, `no-referrer`, `no-store`.
- Errores internos al log; al cliente solo mensajes genéricos.

## Prueba local sin PHP

```powershell
# Desde D:\TI3062-05
powershell -ExecutionPolicy Bypass -File .\serve.ps1 -Port 8085
# Abrir http://localhost:8085/tienda/
```

La interfaz funciona en modo demostración; la API requiere PHP y MariaDB.
