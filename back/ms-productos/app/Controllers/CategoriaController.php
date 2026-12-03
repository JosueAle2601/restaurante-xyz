<?php

namespace App\Controllers;

use App\Models\Categoria;
use Psr\Http\Message\ResponseInterface as Response;
use Psr\Http\Message\ServerRequestInterface as Request;

class CategoriaController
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
        return $this->json($response, [
            'success' => true,
            'data' => Categoria::with('productos')->get()
        ]);
    }

    public function show(Request $request, Response $response, array $args): Response
    {
        $categoria = Categoria::with('productos')->find($args['id']);

        if (!$categoria) {
            return $this->json($response, [
                'success' => false,
                'message' => 'Categoría no encontrada'
            ], 404);
        }

        return $this->json($response, [
            'success' => true,
            'data' => $categoria
        ]);
    }

    public function store(Request $request, Response $response): Response
    {
        $data = (array) $request->getParsedBody();

        if (empty($data['nombre'])) {
            return $this->json($response, [
                'success' => false,
                'message' => 'El nombre de la categoría es obligatorio'
            ], 422);
        }

        if (Categoria::where('nombre', $data['nombre'])->exists()) {
            return $this->json($response, [
                'success' => false,
                'message' => 'La categoría ya existe'
            ], 409);
        }

        $categoria = Categoria::create([
            'nombre' => $data['nombre'],
            'descripcion' => $data['descripcion'] ?? null
        ]);

        return $this->json($response, [
            'success' => true,
            'message' => 'Categoría creada correctamente',
            'data' => $categoria
        ], 201);
    }

    public function update(Request $request, Response $response, array $args): Response
    {
        $categoria = Categoria::find($args['id']);

        if (!$categoria) {
            return $this->json($response, [
                'success' => false,
                'message' => 'Categoría no encontrada'
            ], 404);
        }

        $data = (array) $request->getParsedBody();

        if (isset($data['nombre'])) {
            $exists = Categoria::where('nombre', $data['nombre'])
                ->where('id', '!=', $categoria->id)
                ->exists();

            if ($exists) {
                return $this->json($response, [
                    'success' => false,
                    'message' => 'El nombre ya está registrado'
                ], 409);
            }
        }

        $categoria->fill(array_intersect_key($data, array_flip([
            'nombre',
            'descripcion'
        ])));

        $categoria->save();

        return $this->json($response, [
            'success' => true,
            'message' => 'Categoría actualizada correctamente',
            'data' => $categoria
        ]);
    }

    public function delete(Request $request, Response $response, array $args): Response
    {
        $categoria = Categoria::find($args['id']);

        if (!$categoria) {
            return $this->json($response, [
                'success' => false,
                'message' => 'Categoría no encontrada'
            ], 404);
        }

        if ($categoria->productos()->exists()) {
            return $this->json($response, [
                'success' => false,
                'message' => 'No se puede eliminar una categoría que contiene productos'
            ], 409);
        }

        $categoria->delete();

        return $this->json($response, [
            'success' => true,
            'message' => 'Categoría eliminada correctamente'
        ]);
    }
}
