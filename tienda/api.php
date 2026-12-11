<?php
/**
 * Tienda Aurora · API de pedidos
 * TI3062-05 · PHP 8.3 + MariaDB 10.11 sobre web-05 -> bd-05
 *
 * Reglas de seguridad:
 *  - Credenciales fuera del repositorio (config.php o variables de entorno).
 *  - Consultas preparadas con PDO y emulación desactivada.
 *  - El precio y el total se calculan en el servidor desde el catálogo.
 *  - Respuestas JSON con cabeceras de seguridad; nunca se exponen trazas.
 */

declare(strict_types=1);

ini_set('display_errors', '0');
ini_set('log_errors', '1');
error_reporting(E_ALL);

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: DENY');
header('Referrer-Policy: no-referrer');
header('Cache-Control: no-store');

const ESTADOS = ['pendiente', 'pagado', 'enviado', 'entregado', 'cancelado'];

function responder(array $payload, int $status = 200): never
{
    http_response_code($status);
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function error(string $message, int $status = 400): never
{
    responder(['ok' => false, 'error' => $message], $status);
}

function cuerpo(): array
{
    $raw = file_get_contents('php://input');
    if ($raw === false || trim($raw) === '') {
        return $_POST;
    }
    $data = json_decode($raw, true);
    if (!is_array($data)) {
        error('El cuerpo de la petición no es JSON válido.', 400);
    }
    return $data;
}

function longitud(string $value): int
{
    return function_exists('mb_strlen') ? mb_strlen($value, 'UTF-8') : strlen($value);
}

function texto(array $data, string $key, int $min = 1, int $max = 255): string
{
    $value = trim((string)($data[$key] ?? ''));
    $len = longitud($value);
    if ($len < $min) {
        error("El campo '$key' es obligatorio.", 422);
    }
    if ($len > $max) {
        error("El campo '$key' supera el máximo de $max caracteres.", 422);
    }
    return $value;
}

/* ---------------- Configuración ---------------- */
// La configuración vive fuera del directorio publicado cuando es posible:
//   /etc/tienda/config.php  (recomendado, 640 root:www-data)
// También se admite config.php junto a api.php para pruebas locales.
$configPath = getenv('TIENDA_CONFIG') ?: '';
if ($configPath === '' || !is_file($configPath)) {
    foreach (['/etc/tienda/config.php', __DIR__ . '/config.php'] as $candidate) {
        if (is_file($candidate)) {
            $configPath = $candidate;
            break;
        }
    }
}
if ($configPath === '' || !is_file($configPath)) {
    error('Falta la configuración del servidor. Cree /etc/tienda/config.php a partir de config.sample.php.', 500);
}
$config = require $configPath;

try {
    $dsn = sprintf(
        'mysql:host=%s;port=%d;dbname=%s;charset=utf8mb4',
        $config['host'] ?? '10.0.6.122',
        (int)($config['port'] ?? 3306),
        $config['name'] ?? 'ti3062_05'
    );
    $pdo = new PDO($dsn, (string)$config['user'], (string)$config['pass'], [
        PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES   => false,
        PDO::ATTR_STRINGIFY_FETCHES  => false,
        PDO::ATTR_TIMEOUT            => 4,
    ]);
} catch (Throwable $e) {
    error_log('Conexión BD fallida: ' . $e->getMessage());
    error('No fue posible conectar con la base de datos.', 503);
}

/* ---------------- Router ---------------- */
$action = $_GET['action'] ?? 'health';
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

try {
    switch ($action) {
        case 'health':
            $version = $pdo->query('SELECT VERSION()')->fetchColumn();
            $pedidos = (int)$pdo->query('SELECT COUNT(*) FROM pedidos')->fetchColumn();
            responder([
                'ok' => true,
                'service' => 'Tienda Aurora API',
                'version' => '1.0.0',
                'database' => 'MariaDB ' . $version,
                'pedidos' => $pedidos,
                'hora' => date('c'),
            ]);
            // no break

        case 'catalogo':
            $categorias = $pdo->query(
                'SELECT id, nombre, descripcion FROM categorias WHERE activa = 1 ORDER BY nombre'
            )->fetchAll();
            $productos = $pdo->query(
                'SELECT id, categoria_id, nombre, descripcion, precio, stock
                   FROM productos WHERE activo = 1 ORDER BY nombre'
            )->fetchAll();
            responder(['ok' => true, 'categorias' => $categorias, 'productos' => $productos]);
            // no break

        case 'pedidos':
            $search = trim((string)($_GET['q'] ?? ''));
            $estado = trim((string)($_GET['estado'] ?? ''));
            $limit  = min(100, max(1, (int)($_GET['limit'] ?? 50)));

            $sql = 'SELECT pd.id, pd.cantidad, pd.precio_unitario, pd.total, pd.estado,
                           pd.observacion, pd.creado_en,
                           cl.nombre AS cliente, cl.email, cl.telefono,
                           pr.nombre AS producto, ca.nombre AS categoria
                      FROM pedidos pd
                      JOIN clientes cl ON cl.id = pd.cliente_id
                      JOIN productos pr ON pr.id = pd.producto_id
                      JOIN categorias ca ON ca.id = pr.categoria_id
                     WHERE 1 = 1';
            $params = [];
            if ($search !== '') {
                $sql .= ' AND (cl.nombre LIKE :q1 OR cl.email LIKE :q2 OR pr.nombre LIKE :q3)';
                $like = '%' . $search . '%';
                $params[':q1'] = $like;
                $params[':q2'] = $like;
                $params[':q3'] = $like;
            }
            if ($estado !== '') {
                if (!in_array($estado, ESTADOS, true)) {
                    error('Estado de pedido no válido.', 422);
                }
                $sql .= ' AND pd.estado = :estado';
                $params[':estado'] = $estado;
            }
            $sql .= ' ORDER BY pd.creado_en DESC, pd.id DESC LIMIT ' . $limit;

            $stmt = $pdo->prepare($sql);
            $stmt->execute($params);
            responder(['ok' => true, 'pedidos' => $stmt->fetchAll()]);
            // no break

        case 'metricas':
            $resumen = $pdo->query(
                "SELECT COUNT(*) AS pedidos,
                        COALESCE(SUM(total), 0) AS ventas,
                        COALESCE(AVG(total), 0) AS ticket
                   FROM pedidos
                  WHERE estado <> 'cancelado'"
            )->fetch();
            $porEstado = $pdo->query(
                'SELECT estado, COUNT(*) AS cantidad FROM pedidos GROUP BY estado ORDER BY cantidad DESC'
            )->fetchAll();
            $top = $pdo->query(
                "SELECT pr.nombre AS producto, SUM(pd.cantidad) AS unidades, SUM(pd.total) AS venta
                   FROM pedidos pd
                   JOIN productos pr ON pr.id = pd.producto_id
                  WHERE pd.estado <> 'cancelado'
                  GROUP BY pr.id, pr.nombre
                  ORDER BY venta DESC
                  LIMIT 5"
            )->fetchAll();
            $serie = $pdo->query(
                "SELECT DATE(creado_en) AS dia, COUNT(*) AS pedidos, COALESCE(SUM(total), 0) AS venta
                   FROM pedidos
                  WHERE creado_en >= (CURRENT_DATE - INTERVAL 6 DAY)
                    AND estado <> 'cancelado'
                  GROUP BY DATE(creado_en)
                  ORDER BY dia"
            )->fetchAll();
            responder([
                'ok' => true,
                'resumen' => $resumen,
                'porEstado' => $porEstado,
                'topProductos' => $top,
                'serie' => $serie,
            ]);
            // no break

        case 'pedido':
            if ($method !== 'POST') {
                error('Método no permitido para crear pedidos.', 405);
            }
            $data = cuerpo();

            $nombre   = texto($data, 'nombre', 2, 80);
            $email    = texto($data, 'email', 5, 120);
            $telefono = trim((string)($data['telefono'] ?? ''));
            $productoId = (int)($data['producto_id'] ?? 0);
            $cantidad   = (int)($data['cantidad'] ?? 0);
            $estado     = (string)($data['estado'] ?? 'pendiente');
            $observacion = trim((string)($data['observacion'] ?? ''));

            if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
                error('El correo electrónico no es válido.', 422);
            }
            if ($telefono !== '' && !preg_match('/^[0-9 +().-]{6,20}$/', $telefono)) {
                error('El teléfono contiene caracteres no permitidos.', 422);
            }
            if (!in_array($estado, ESTADOS, true)) {
                error('Estado de pedido no válido.', 422);
            }
            if ($cantidad < 1 || $cantidad > 99) {
                error('La cantidad debe estar entre 1 y 99.', 422);
            }
            if (longitud($observacion) > 240) {
                error('La observación supera los 240 caracteres.', 422);
            }

            $stmt = $pdo->prepare(
                'SELECT id, precio, stock, activo FROM productos WHERE id = :id'
            );
            $stmt->execute([':id' => $productoId]);
            $producto = $stmt->fetch();
            if (!$producto || (int)$producto['activo'] !== 1) {
                error('El producto seleccionado no existe o está inactivo.', 404);
            }
            if ((int)$producto['stock'] < $cantidad) {
                error('No hay stock suficiente para la cantidad solicitada.', 409);
            }

            $precio = (float)$producto['precio'];
            $total  = round($precio * $cantidad, 2);

            $pdo->beginTransaction();
            try {
                $stmt = $pdo->prepare('SELECT id FROM clientes WHERE email = :email');
                $stmt->execute([':email' => $email]);
                $clienteId = $stmt->fetchColumn();

                if ($clienteId === false) {
                    $stmt = $pdo->prepare(
                        'INSERT INTO clientes (nombre, email, telefono) VALUES (:nombre, :email, :telefono)'
                    );
                    $stmt->execute([':nombre' => $nombre, ':email' => $email, ':telefono' => $telefono]);
                    $clienteId = (int)$pdo->lastInsertId();
                } else {
                    $stmt = $pdo->prepare(
                        'UPDATE clientes SET nombre = :nombre, telefono = :telefono WHERE id = :id'
                    );
                    $stmt->execute([':nombre' => $nombre, ':telefono' => $telefono, ':id' => (int)$clienteId]);
                    $clienteId = (int)$clienteId;
                }

                $stmt = $pdo->prepare(
                    'INSERT INTO pedidos
                       (cliente_id, producto_id, cantidad, precio_unitario, total, estado, observacion)
                     VALUES (:cliente, :producto, :cantidad, :precio, :total, :estado, :observacion)'
                );
                $stmt->execute([
                    ':cliente' => $clienteId,
                    ':producto' => $productoId,
                    ':cantidad' => $cantidad,
                    ':precio' => $precio,
                    ':total' => $total,
                    ':estado' => $estado,
                    ':observacion' => $observacion,
                ]);
                $pedidoId = (int)$pdo->lastInsertId();

                $stmt = $pdo->prepare(
                    'UPDATE productos SET stock = stock - :cantidad WHERE id = :id AND stock >= :minimo'
                );
                $stmt->execute([
                    ':cantidad' => $cantidad,
                    ':id' => $productoId,
                    ':minimo' => $cantidad,
                ]);
                if ($stmt->rowCount() !== 1) {
                    throw new RuntimeException('Stock insuficiente al confirmar el pedido.');
                }

                $pdo->commit();
            } catch (Throwable $e) {
                $pdo->rollBack();
                error_log('Alta de pedido fallida: ' . $e->getMessage());
                error('No fue posible registrar el pedido. Intente nuevamente.', 500);
            }

            responder([
                'ok' => true,
                'pedido' => [
                    'id' => $pedidoId,
                    'cliente' => $nombre,
                    'producto_id' => $productoId,
                    'cantidad' => $cantidad,
                    'precio_unitario' => $precio,
                    'total' => $total,
                    'estado' => $estado,
                ],
            ], 201);
            // no break

        case 'estado':
            if ($method !== 'POST') {
                error('Método no permitido.', 405);
            }
            $data = cuerpo();
            $id = (int)($data['id'] ?? 0);
            $estado = (string)($data['estado'] ?? '');
            if ($id <= 0 || !in_array($estado, ESTADOS, true)) {
                error('Pedido o estado no válido.', 422);
            }
            $stmt = $pdo->prepare('UPDATE pedidos SET estado = :estado WHERE id = :id');
            $stmt->execute([':estado' => $estado, ':id' => $id]);
            if ($stmt->rowCount() === 0) {
                error('El pedido no existe o el estado ya era el mismo.', 404);
            }
            responder(['ok' => true, 'id' => $id, 'estado' => $estado]);
            // no break

        default:
            error('Acción no reconocida.', 404);
    }
} catch (PDOException $e) {
    error_log('Error de base de datos: ' . $e->getMessage());
    error('Error al ejecutar la operación en la base de datos.', 500);
} catch (Throwable $e) {
    error_log('Error inesperado: ' . $e->getMessage());
    error('Error interno del servidor.', 500);
}
