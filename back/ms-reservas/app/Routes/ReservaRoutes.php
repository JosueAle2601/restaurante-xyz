<?php

use Slim\App;
use App\Controllers\MesaController;
use App\Controllers\ReservaController;
use App\Middlewares\AuthMiddleware;

return function (App $app) {

    $mesa = new MesaController();
    $reserva = new ReservaController();

    $app->get('/', function ($request, $response) {
        $response->getBody()->write(json_encode([
            'success' => true,
            'service' => 'ms-reservas',
            'status' => 'active'
        ]));

        return $response->withHeader('Content-Type', 'application/json');
    });

    $app->group('/api/v1', function ($group) use ($mesa, $reserva) {

        // Mesas
        $group->get('/mesas', [$mesa, 'index']);
        $group->get('/mesas/{id}', [$mesa, 'show']);
        $group->post('/mesas', [$mesa, 'store']);
        $group->put('/mesas/{id}', [$mesa, 'update']);
        $group->delete('/mesas/{id}', [$mesa, 'delete']);

        // Reservas
        $group->get('/reservas', [$reserva, 'index']);
        $group->get('/reservas/fecha/{fecha}', [$reserva, 'byDate']);
        $group->get('/reservas/{id}', [$reserva, 'show']);
        $group->post('/reservas', [$reserva, 'store']);
        $group->put('/reservas/{id}', [$reserva, 'update']);
        $group->delete('/reservas/{id}', [$reserva, 'delete']);

    })->add(new AuthMiddleware());
};
