<?php

namespace App\Controllers;

use App\Models\Mesa;
use Psr\Http\Message\ResponseInterface as Response;
use Psr\Http\Message\ServerRequestInterface as Request;

class MesaController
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
            'data' => Mesa::with('reservas')->get()
        ]);
    }

    public function show(Request $request, Response $response, array $args): Response
    {
        $mesa = Mesa::with('reservas')->find($args['id']);

        if (!$mesa) {
            return $this->json($response, [
                'success' => false,
                'message' => 'Mesa no encontrada'
            ], 404);
        }

        return $this->json($response, [
            'success' => true,
            'data' => $mesa
        ]);
    }

    public function store(Request $request, Response $response): Response
    {
        $data = (array) $request->getParsedBody();

        if (
            empty($data['numero']) ||
            !isset($data['capacidad']) ||
            !is_numeric($data['capacidad']) ||
            (int) $data['capacidad'] < 1
        ) {
            return $this->json($response, [
                'success' => false,
                'message' => 'Número y capacidad válida son obligatorios'
            ], 422);
        }

        if (Mesa::where('numero', $data['numero'])->exists()) {
            return $this->json($response, [
                'success' => false,
                'message' => 'El número de mesa ya existe'
            ], 409);
        }

        $mesa = Mesa::create([
            'numero' => $data['numero'],
            'capacidad' => (int) $data['capacidad'],
            'estado' => $data['estado'] ?? 'disponible'
        ]);

        return $this->json($response, [
            'success' => true,
            'message' => 'Mesa creada correctamente',
            'data' => $mesa
        ], 201);
    }

    public function update(Request $request, Response $response, array $args): Response
    {
        $mesa = Mesa::find($args['id']);

        if (!$mesa) {
            return $this->json($response, [
                'success' => false,
                'message' => 'Mesa no encontrada'
            ], 404);
        }

        $data = (array) $request->getParsedBody();

        if (isset($data['capacidad'])) {
            if (!is_numeric($data['capacidad']) || (int) $data['capacidad'] < 1) {
                return $this->json($response, [
                    'success' => false,
                    'message' => 'Capacidad inválida'
                ], 422);
            }
        }

        if (isset($data['numero'])) {
            $exists = Mesa::where('numero', $data['numero'])
                ->where('id', '!=', $mesa->id)
                ->exists();

            if ($exists) {
                return $this->json($response, [
                    'success' => false,
                    'message' => 'El número de mesa ya existe'
                ], 409);
            }
        }

        $mesa->fill(array_intersect_key($data, array_flip([
            'numero',
            'capacidad',
            'estado'
        ])));

        $mesa->save();

        return $this->json($response, [
            'success' => true,
            'message' => 'Mesa actualizada correctamente',
            'data' => $mesa
        ]);
    }

    public function delete(Request $request, Response $response, array $args): Response
    {
        $mesa = Mesa::find($args['id']);

        if (!$mesa) {
            return $this->json($response, [
                'success' => false,
                'message' => 'Mesa no encontrada'
            ], 404);
        }

        if ($mesa->reservas()->exists()) {
            return $this->json($response, [
                'success' => false,
                'message' => 'No se puede eliminar una mesa que tiene reservas asociadas'
            ], 409);
        }

        $mesa->delete();

        return $this->json($response, [
            'success' => true,
            'message' => 'Mesa eliminada correctamente'
        ]);
    }
}
