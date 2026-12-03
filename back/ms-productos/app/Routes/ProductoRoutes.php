<?php

use Slim\App;
use App\Controllers\CategoriaController;
use App\Controllers\ProductoController;
use App\Middlewares\AuthMiddleware;

return function (App $app) {

    $categoria = new CategoriaController();
    $producto = new ProductoController();

    $app->get('/', function ($request, $response) {
        $response->getBody()->write(json_encode([
            'success' => true,
            'service' => 'ms-productos',
            'status' => 'active'
        ]));

        return $response->withHeader('Content-Type', 'application/json');
    });

    $app->group('/api/v1', function ($group) use ($categoria, $producto) {

        // Categorías
        $group->get('/categorias', [$categoria, 'index']);
        $group->get('/categorias/{id}', [$categoria, 'show']);
        $group->post('/categorias', [$categoria, 'store']);
        $group->put('/categorias/{id}', [$categoria, 'update']);
        $group->delete('/categorias/{id}', [$categoria, 'delete']);

        // Productos
        $group->get('/productos', [$producto, 'index']);
        $group->get('/productos/categoria/{id}', [$producto, 'byCategory']);
        $group->get('/productos/{id}', [$producto, 'show']);
        $group->post('/productos', [$producto, 'store']);
        $group->put('/productos/{id}', [$producto, 'update']);
        $group->delete('/productos/{id}', [$producto, 'delete']);

    })->add(new AuthMiddleware());
};
