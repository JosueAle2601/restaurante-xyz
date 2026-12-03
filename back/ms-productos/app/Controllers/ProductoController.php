<?php

namespace App\Controllers;

use App\Models\Producto;
use App\Models\Categoria;
use Psr\Http\Message\ResponseInterface as Response;
use Psr\Http\Message\ServerRequestInterface as Request;

class ProductoController
{
    private function json(Response $response, array $data, int $status = 200): Response
    {
        $response->getBody()->write(json_encode($data));

        return $response
            ->withStatus($status)
            ->withHeader('Content-Type', 'application/json');
    }

    public function index(Request $request, Response $response): Response
    {
        $productos = Producto::with('categoria')->get();

        return $this->json($response, [
            'success' => true,
            'data' => $productos
        ]);
    }

    public function show(Request $request, Response $response, array $args): Response
    {
        $producto = Producto::with('categoria')->find($args['id']);

        if (!$producto) {
            return $this->json($response, [
                'success' => false,
                'message' => 'Producto no encontrado'
            ], 404);
        }

        return $this->json($response, [
            'success' => true,
            'data' => $producto
        ]);
    }

    public function byCategory(Request $request, Response $response, array $args): Response
    {
        $productos = Producto::with('categoria')
            ->where('categoria_id', $args['id'])
            ->get();

        return $this->json($response, [
            'success' => true,
            'data' => $productos
        ]);
    }

    public function store(Request $request, Response $response): Response
    {
        $data = (array) $request->getParsedBody();

        $required = [
            'nombre',
            'precio',
            'categoria_id'
        ];

        foreach ($required as $field) {
            if (!isset($data[$field]) || $data[$field] === '') {
                return $this->json($response, [
                    'success' => false,
                    'message' => "El campo {$field} es obligatorio"
                ], 422);
            }
        }

        if (!is_numeric($data['precio']) || (float) $data['precio'] < 0) {
            return $this->json($response, [
                'success' => false,
                'message' => 'El precio debe ser un número válido'
            ], 422);
        }

        $categoria = Categoria::find($data['categoria_id']);

        if (!$categoria) {
            return $this->json($response, [
                'success' => false,
                'message' => 'La categoría indicada no existe'
            ], 404);
        }

        $producto = Producto::create([
            'nombre' => $data['nombre'],
            'descripcion' => $data['descripcion'] ?? null,
            'precio' => $data['precio'],
            'disponible' => $data['disponible'] ?? true,
            'categoria_id' => $data['categoria_id']
        ]);

        return $this->json($response, [
            'success' => true,
            'message' => 'Producto creado correctamente',
            'data' => $producto->load('categoria')
        ], 201);
    }

    public function update(Request $request, Response $response, array $args): Response
    {
        $producto = Producto::find($args['id']);

        if (!$producto) {
            return $this->json($response, [
                'success' => false,
                'message' => 'Producto no encontrado'
            ], 404);
        }

        $data = (array) $request->getParsedBody();

        if (isset($data['precio']) &&
            (!is_numeric($data['precio']) || (float) $data['precio'] < 0)) {
            return $this->json($response, [
                'success' => false,
                'message' => 'Precio inválido'
            ], 422);
        }

        if (isset($data['categoria_id']) &&
            !Categoria::where('id', $data['categoria_id'])->exists()) {
            return $this->json($response, [
                'success' => false,
                'message' => 'La categoría no existe'
            ], 404);
        }

        $allowed = [
            'nombre',
            'descripcion',
            'precio',
            'disponible',
            'categoria_id'
        ];

        $producto->fill(array_intersect_key($data, array_flip($allowed)));

        $producto->save();

        return $this->json($response, [
            'success' => true,
            'message' => 'Producto actualizado correctamente',
            'data' => $producto->load('categoria')
        ]);
    }

    public function delete(Request $request, Response $response, array $args): Response
    {
        $producto = Producto::find($args['id']);

        if (!$producto) {
            return $this->json($response, [
                'success' => false,
                'message' => 'Producto no encontrado'
            ], 404);
        }

        $producto->delete();

        return $this->json($response, [
            'success' => true,
            'message' => 'Producto eliminado correctamente'
        ]);
    }
}
