<?php

namespace App\Controllers;

use App\Models\Reserva;
use App\Models\Mesa;
use Psr\Http\Message\ResponseInterface as Response;
use Psr\Http\Message\ServerRequestInterface as Request;

class ReservaController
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
        $reservas = Reserva::with('mesa')->orderBy('fecha')->orderBy('hora')->get();

        return $this->json($response, [
            'success' => true,
            'data' => $reservas
        ]);
    }

    public function show(Request $request, Response $response, array $args): Response
    {
        $reserva = Reserva::with('mesa')->find($args['id']);

        if (!$reserva) {
            return $this->json($response, [
                'success' => false,
                'message' => 'Reserva no encontrada'
            ], 404);
        }

        return $this->json($response, [
            'success' => true,
            'data' => $reserva
        ]);
    }

    public function byDate(Request $request, Response $response, array $args): Response
    {
        $reservas = Reserva::with('mesa')
            ->where('fecha', $args['fecha'])
            ->get();

        return $this->json($response, [
            'success' => true,
            'data' => $reservas
        ]);
    }

    public function store(Request $request, Response $response): Response
    {
        $data = (array) $request->getParsedBody();

        $required = [
            'nombre_cliente',
            'telefono_cliente',
            'cantidad_personas',
            'fecha',
            'hora',
            'mesa_id'
        ];

        foreach ($required as $field) {
            if (!isset($data[$field]) || $data[$field] === '') {
                return $this->json($response, [
                    'success' => false,
                    'message' => "El campo {$field} es obligatorio"
                ], 422);
            }
        }

        if (!is_numeric($data['cantidad_personas']) || (int) $data['cantidad_personas'] < 1) {
            return $this->json($response, [
                'success' => false,
                'message' => 'Cantidad de personas inválida'
            ], 422);
        }

        $fecha = \DateTime::createFromFormat('!Y-m-d', $data['fecha']);

		if (!$fecha || $fecha->format('Y-m-d') !== $data['fecha']) {
			return $this->json($response, [
				'success' => false,
				'message' => 'La fecha debe tener formato YYYY-MM-DD'
			], 422);
		}

		// VALIDAR FORMATO DE HORA
		$hora = \DateTime::createFromFormat(
			'!H:i:s',
			$data['hora']
		);

		if (
			!$hora ||
			$hora->format('H:i:s') !== $data['hora']
		) {
			return $this->json($response, [
				'success' => false,
				'message' => 'La hora debe tener formato HH:MM:SS'
			], 422);
		}

        $mesa = Mesa::find($data['mesa_id']);

        if (!$mesa) {
            return $this->json($response, [
                'success' => false,
                'message' => 'La mesa no existe'
            ], 404);
        }

        if ($mesa->estado !== 'disponible') {
            return $this->json($response, [
                'success' => false,
                'message' => 'La mesa no está disponible'
            ], 409);
        }

        if ((int) $data['cantidad_personas'] > $mesa->capacidad) {
            return $this->json($response, [
                'success' => false,
                'message' => 'La capacidad de la mesa es insuficiente'
            ], 422);
        }

        $conflict = Reserva::where('mesa_id', $mesa->id)
            ->where('fecha', $data['fecha'])
            ->where('hora', $data['hora'])
            ->whereIn('estado', ['pendiente', 'confirmada'])
            ->exists();

        if ($conflict) {
            return $this->json($response, [
                'success' => false,
                'message' => 'La mesa ya tiene una reserva en esa fecha y hora'
            ], 409);
        }

        $reserva = Reserva::create([
            'nombre_cliente' => $data['nombre_cliente'],
            'telefono_cliente' => $data['telefono_cliente'],
            'cantidad_personas' => (int) $data['cantidad_personas'],
            'fecha' => $data['fecha'],
            'hora' => $data['hora'],
            'observaciones' => $data['observaciones'] ?? null,
            'estado' => $data['estado'],
            'mesa_id' => $mesa->id
        ]);

        return $this->json($response, [
            'success' => true,
            'message' => 'Reserva creada correctamente',
            'data' => $reserva->load('mesa')
        ], 201);
    }

    public function update(Request $request, Response $response, array $args): Response
	{
		$reserva = Reserva::find($args['id']);

		if (!$reserva) {
			return $this->json($response, [
				'success' => false,
				'message' => 'Reserva no encontrada'
			], 404);
		}

		$data = (array) $request->getParsedBody();

		// Obtener los valores nuevos o conservar los actuales
		$mesaId = $data['mesa_id'] ?? $reserva->mesa_id;

		$cantidad = $data['cantidad_personas']
			?? $reserva->cantidad_personas;

		// Buscar y validar la mesa
		$mesa = Mesa::find($mesaId);

		if (!$mesa) {
			return $this->json($response, [
				'success' => false,
				'message' => 'La mesa no existe'
			], 404);
		}

		// Validar cantidad de personas
		if (!is_numeric($cantidad) || (int) $cantidad < 1) {
			return $this->json($response, [
				'success' => false,
				'message' => 'Cantidad de personas inválida'
			], 422);
		}

		// Validar capacidad de la mesa
		if ((int) $cantidad > $mesa->capacidad) {
			return $this->json($response, [
				'success' => false,
				'message' => 'La capacidad de la mesa es insuficiente'
			], 422);
		}

		// Campos permitidos para actualizar
		$allowed = [
			'nombre_cliente',
			'telefono_cliente',
			'cantidad_personas',
			'fecha',
			'hora',
			'observaciones',
			'estado',
			'mesa_id'
		];

		$reserva->fill(array_intersect_key($data, array_flip($allowed)));

		$reserva->save();

		return $this->json($response, [
			'success' => true,
			'message' => 'Reserva actualizada correctamente',
			'data' => $reserva->load('mesa')
		]);
	}

    public function delete(Request $request, Response $response, array $args): Response
    {
        $reserva = Reserva::find($args['id']);

        if (!$reserva) {
            return $this->json($response, [
                'success' => false,
                'message' => 'Reserva no encontrada'
            ], 404);
        }

        $reserva->estado = 'cancelada';
        $reserva->save();

        return $this->json($response, [
            'success' => true,
            'message' => 'Reserva cancelada correctamente'
        ]);
    }
}
