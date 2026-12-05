<?php

use Slim\Factory\AppFactory;
use App\Middlewares\CorsMiddleware;

require __DIR__ . '/../vendor/autoload.php';

// Variables de entorno
$dotenv = Dotenv\Dotenv::createImmutable(
    dirname(__DIR__)
);

$dotenv->safeLoad();

// Conexión a base de datos
require __DIR__ . '/../app/Config/Database.php';

// Crear aplicación
$app = AppFactory::create();

// Middlewares
$app->addBodyParsingMiddleware();
$app->addRoutingMiddleware();

// Manejo de errores
$displayErrors = ($_ENV['APP_ENV'] ?? 'production') === 'local';

$app->addErrorMiddleware(
    $displayErrors,
    true,
    true
);

// CORS al exterior de los demás middlewares
$app->add(new CorsMiddleware());

// Rutas
$routes = require __DIR__ . '/../app/Routes/ProductoRoutes.php';

$routes($app);

// Ejecutar
$app->run();
