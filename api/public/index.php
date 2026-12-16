<?php

declare(strict_types=1);

spl_autoload_register(function (string $class): void {
    $prefix = 'App\\';
    if (strncmp($prefix, $class, strlen($prefix)) !== 0) {
        return;
    }
    $relative = str_replace('\\', '/', substr($class, strlen($prefix)));
    $file = __DIR__ . '/../src/' . $relative . '.php';
    if (is_file($file)) {
        require $file;
    }
});

use App\Controllers\InfirmerieController;
use App\Helpers\Request;
use App\Helpers\Response;
use App\Helpers\Router;

$app = require __DIR__ . '/../config/app.php';

$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
$allowed = in_array($origin, $app['cors_origins'], true) || ($app['env'] ?? 'local') === 'local';
if ($allowed) {
    header('Access-Control-Allow-Origin: ' . ($origin ?: '*'));
    header('Access-Control-Allow-Credentials: true');
}
header('Access-Control-Allow-Methods: GET, POST, PUT, PATCH, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With');

if (Request::method() === 'OPTIONS') {
    http_response_code(204);
    exit;
}

$router = new Router();
$api = new InfirmerieController();

$router->get('/', fn() => Response::success(['name' => 'Infirmerie UKAG API', 'time' => date('c')], 'API opérationnelle'));
$router->post('/auth/login', fn() => $api->login());
$router->post('/auth/register', fn() => $api->register());
$router->get('/auth/me', fn() => $api->me());
$router->put('/auth/password', fn() => $api->changePassword());

$router->get('/utilisateurs', fn() => $api->users());
$router->get('/utilisateurs/{id}', fn($p) => $api->user($p));
$router->put('/utilisateurs/{id}', fn($p) => $api->updateUser($p));
$router->patch('/utilisateurs/{id}', fn($p) => $api->updateUser($p));

$router->get('/medicaments', fn() => $api->medicaments());
$router->get('/medicaments/by-name/{name}', fn($p) => $api->medicamentByName($p));
$router->get('/medicaments/{id}', fn($p) => $api->medicament($p));
$router->post('/medicaments', fn() => $api->createMedicament());
$router->put('/medicaments/{id}', fn($p) => $api->updateMedicament($p));
$router->patch('/medicaments/{id}/quantity', fn($p) => $api->updateQuantity($p));
$router->patch('/medicaments/{id}/active', fn($p) => $api->setActive($p));

$router->get('/consultations', fn() => $api->consultations());
$router->get('/consultations/{id}', fn($p) => $api->consultation($p));
$router->post('/consultations', fn() => $api->createConsultation());
$router->put('/consultations/{id}', fn($p) => $api->updateConsultation($p));
$router->delete('/consultations/{id}', fn($p) => $api->deleteConsultation($p));

$router->get('/historique', fn() => $api->historique());
$router->post('/historique', fn() => $api->createHistorique());

$router->get('/notifications', fn() => $api->notifications());
$router->post('/notifications', fn() => $api->createNotification());
$router->patch('/notifications/{id}/read', fn($p) => $api->markNotification($p));
$router->post('/notifications/read-all', fn() => $api->markAllNotifications());

try {
    $router->dispatch(Request::method(), Request::path());
} catch (Throwable $e) {
    $debug = ($app['env'] ?? 'local') === 'local';
    Response::error(
        $debug ? $e->getMessage() : 'Erreur serveur',
        500,
        $debug ? ['file' => $e->getFile(), 'line' => $e->getLine()] : null
    );
}
