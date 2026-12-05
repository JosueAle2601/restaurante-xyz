<?php

use Slim\Factory\AppFactory;
use App\Middlewares\CorsMiddleware;

require __DIR__ . '/../vendor/autoload.php';

// Cargar variables de entorno
$dotenv = Dotenv\Dotenv::createImmutable(
    dirname(__DIR__)
);

$dotenv->safeLoad();

// Configurar base de datos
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

// CORS
$app->add(new CorsMiddleware());

// Rutas
$routes = require __DIR__ . '/../app/Routes/AuthRoutes.php';

$routes($app);

// Ejecutar aplicación
$app->run();
