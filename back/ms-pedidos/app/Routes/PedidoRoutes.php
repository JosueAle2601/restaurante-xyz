<?php

use Slim\App;
use App\Controllers\PedidoController;
use App\Controllers\DetallePedidoController;
use App\Middlewares\AuthMiddleware;

return function (App $app) {

    $pedido = new PedidoController();
    $detalle = new DetallePedidoController();

    $app->get('/', function ($request, $response) {
        $response->getBody()->write(json_encode([
            'success' => true,
            'service' => 'ms-pedidos',
            'status' => 'active'
        ]));

        return $response->withHeader('Content-Type', 'application/json');
    });

    $app->group('/api/v1', function ($group) use ($pedido, $detalle) {

        // Pedidos
        $group->get('/pedidos', [$pedido, 'index']);
        $group->get('/pedidos/{id}', [$pedido, 'show']);
        $group->post('/pedidos', [$pedido, 'store']);
		$group->put('/pedidos/{id}', [$pedido, 'update']);
        $group->patch('/pedidos/{id}/estado', [$pedido, 'updateStatus']);
        $group->delete('/pedidos/{id}', [$pedido, 'delete']);

        // Detalles
        $group->get('/detalles-pedidos', [$detalle, 'index']);
        $group->get('/detalles-pedidos/{id}', [$detalle, 'show']);

    })->add(new AuthMiddleware());
};
