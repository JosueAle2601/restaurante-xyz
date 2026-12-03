<?php

namespace App\Controllers;

use App\Models\DetallePedido;
use Psr\Http\Message\ResponseInterface as Response;
use Psr\Http\Message\ServerRequestInterface as Request;

class DetallePedidoController
{
    public function index(Request $request, Response $response): Response
    {
        $detalles = DetallePedido::with('pedido')->get();

        $response->getBody()->write(json_encode([
            'success' => true,
            'data' => $detalles
        ]));

        return $response->withHeader('Content-Type', 'application/json');
    }

    public function show(Request $request, Response $response, array $args): Response
    {
        $detalle = DetallePedido::with('pedido')->find($args['id']);

        if (!$detalle) {
            $response->getBody()->write(json_encode([
                'success' => false,
                'message' => 'Detalle no encontrado'
            ]));

            return $response
                ->withStatus(404)
                ->withHeader('Content-Type', 'application/json');
        }

        $response->getBody()->write(json_encode([
            'success' => true,
            'data' => $detalle
        ]));

        return $response->withHeader('Content-Type', 'application/json');
    }
}
