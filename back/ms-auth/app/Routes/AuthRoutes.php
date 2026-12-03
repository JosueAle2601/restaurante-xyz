<?php

use Slim\App;
use App\Controllers\AuthController;
use Illuminate\Database\Capsule\Manager as Capsule;

return function (App $app) {

    $controller = new AuthController();

    // Ruta pública
    $app->get('/', function ($request, $response) {

        $response->getBody()->write(json_encode([
            'success' => true,
            'service' => 'Authentication Microservice',
            'status' => 'active'
        ]));

        return $response->withHeader(
            'Content-Type',
            'application/json'
        );
    });

    // Ruta de health check
    $app->get('/health', function ($request, $response) {

        try {

            Capsule::connection()->getPdo();

            $response->getBody()->write(json_encode([
                'success' => true,
                'service' => 'ms-auth',
                'status' => 'active',
                'database' => 'connected'
            ]));

            return $response
                ->withStatus(200)
                ->withHeader('Content-Type', 'application/json');

        } catch (\Throwable $e) {

            $response->getBody()->write(json_encode([
                'success' => false,
                'service' => 'ms-auth',
                'status' => 'error',
                'database' => 'disconnected'
            ]));

            return $response
                ->withStatus(503)
                ->withHeader('Content-Type', 'application/json');
        }
    });

    // Rutas de autenticación
    $app->group('/api/v1/auth', function ($group) use ($controller) {

        $group->post('/login', [$controller, 'login']);

        $group->post('/logout', [$controller, 'logout']);

        $group->get('/me', [$controller, 'me']);

        $group->get('/verify', [$controller, 'verify']);

    });
};
