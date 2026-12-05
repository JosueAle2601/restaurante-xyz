<?php

namespace App\Controllers;

use App\Models\Pedido;
use App\Models\DetallePedido;
use GuzzleHttp\Client;
use GuzzleHttp\Exception\GuzzleException;
use Illuminate\Database\Capsule\Manager as Capsule;
use Psr\Http\Message\ResponseInterface as Response;
use Psr\Http\Message\ServerRequestInterface as Request;

class PedidoController
{
    private function json(Response $response, array $data, int $status = 200): Response
    {
        $response->getBody()->write(json_encode($data));

        return $response
            ->withStatus($status)
            ->withHeader('Content-Type', 'application/json');
    }

    private function client(string $url): Client
    {
        return new Client([
            'base_uri' => rtrim($url, '/') . '/',
            'timeout' => 5,
            'connect_timeout' => 3,
            'http_errors' => false
        ]);
    }

    private function externalGet(string $url, string $path, string $token): array
    {
        $response = $this->client($url)->get($path, [
            'headers' => [
                'Authorization' => $token,
                'Accept' => 'application/json'
            ]
        ]);

        $status = $response->getStatusCode();

        $data = json_decode($response->getBody()->getContents(), true);

        if ($status !== 200 || !is_array($data) || empty($data['success'])) {
            throw new \RuntimeException('No se pudo validar información de otro microservicio');
        }

        return $data['data'];
    }

    public function index(Request $request, Response $response): Response
    {
        $pedidos = Pedido::with('detalles')
            ->orderByDesc('created_at')
            ->get();

        return $this->json($response, [
            'success' => true,
            'data' => $pedidos
        ]);
    }

    public function show(Request $request, Response $response, array $args): Response
    {
        $pedido = Pedido::with('detalles')->find($args['id']);

        if (!$pedido) {
            return $this->json($response, [
                'success' => false,
                'message' => 'Pedido no encontrado'
            ], 404);
        }

        return $this->json($response, [
            'success' => true,
            'data' => $pedido
        ]);
    }

    public function store(Request $request, Response $response): Response
    {
        $data = (array) $request->getParsedBody();

        $required = ['mesa_id', 'fecha', 'hora', 'productos'];

        foreach ($required as $field) {
            if (!isset($data[$field]) || $data[$field] === '') {
                return $this->json($response, [
                    'success' => false,
                    'message' => "El campo {$field} es obligatorio"
                ], 422);
            }
        }

		// Validar identificador de la mesa

		if (
			!isset($data['mesa_id']) ||
			!ctype_digit((string) $data['mesa_id']) ||
			(int) $data['mesa_id'] < 1
		) {
			return $this->json($response, [
				'success' => false,
				'message' => 'El identificador de la mesa es inválido'
			], 422);
		}

        if (!is_array($data['productos']) || count($data['productos']) === 0) {
            return $this->json($response, [
                'success' => false,
                'message' => 'El pedido debe contener al menos un producto'
            ], 422);
        }

        $fecha = \DateTime::createFromFormat('!Y-m-d', $data['fecha']);

        if (!$fecha || $fecha->format('Y-m-d') !== $data['fecha']) {
            return $this->json($response, [
                'success' => false,
                'message' => 'Fecha inválida'
            ], 422);
        }

        $hora = \DateTime::createFromFormat('!H:i:s', $data['hora'])
            ?: \DateTime::createFromFormat('!H:i', $data['hora']);

        if (!$hora) {
            return $this->json($response, [
                'success' => false,
                'message' => 'Hora inválida'
            ], 422);
        }

        $token = $request->getHeaderLine('Authorization');

        try {

            // Verificar mesa en ms-reservas

            $mesa = $this->externalGet(
                $_ENV['RESERVAS_SERVICE_URL'] ?? 'http://localhost:8002',
                'api/v1/mesas/' . (int) $data['mesa_id'],
                $token
            );

            if (!is_array($mesa) || ($mesa['estado'] ?? null) !== 'disponible') {
                return $this->json($response, [
                    'success' => false,
                    'message' => 'La mesa no está disponible'
                ], 409);
            }

            $detalles = [];
            $subtotal = 0;

            // Consultar cada producto en ms-productos

            foreach ($data['productos'] as $item) {

                if (
					!isset($item['producto_id'], $item['cantidad']) ||
					!ctype_digit((string) $item['producto_id']) ||
					!ctype_digit((string) $item['cantidad']) ||
					(int) $item['producto_id'] < 1 ||
					(int) $item['cantidad'] < 1
				) {
					return $this->json($response, [
						'success' => false,
						'message' => 'Producto o cantidad inválida'
					], 422);
				}

                $producto = $this->externalGet(
                    $_ENV['PRODUCTOS_SERVICE_URL'] ?? 'http://localhost:8003',
                    'api/v1/productos/' . (int) $item['producto_id'],
                    $token
                );

                if (
                    !is_array($producto) ||
                    empty($producto['disponible'])
                ) {
                    return $this->json($response, [
                        'success' => false,
                        'message' => 'Uno de los productos no está disponible'
                    ], 409);
                }

                $cantidad = (int) $item['cantidad'];
                $precio = (float) $producto['precio'];

                $lineSubtotal = round($cantidad * $precio, 2);

                $subtotal += $lineSubtotal;

                $detalles[] = [
                    'producto_id' => $producto['id'],
                    'nombre_producto' => $producto['nombre'],
                    'cantidad' => $cantidad,
                    'precio_unitario' => $precio,
                    'subtotal' => $lineSubtotal
                ];
            }

            $subtotal = round($subtotal, 2);

            // Guardar pedido y detalles en una transacción

            $pedido = Capsule::connection()->transaction(function () use (
                $data,
                $detalles,
                $subtotal
            ) {

                $pedido = Pedido::create([
                    'mesa_id' => (int) $data['mesa_id'],
                    'fecha' => $data['fecha'],
                    'hora' => strlen($data['hora']) === 5
                        ? $data['hora'] . ':00'
                        : $data['hora'],
                    'subtotal' => $subtotal,
                    'total' => $subtotal,
                    'estado' => 'pendiente'
                ]);

                foreach ($detalles as $detalle) {
                    $pedido->detalles()->create($detalle);
                }

                return $pedido->load('detalles');
            });

            return $this->json($response, [
                'success' => true,
                'message' => 'Pedido creado correctamente',
                'data' => $pedido
            ], 201);

        } catch (GuzzleException $e) {

            return $this->json($response, [
                'success' => false,
                'message' => 'No fue posible comunicarse con los microservicios de productos o reservas'
            ], 503);

        } catch (\RuntimeException $e) {

            return $this->json($response, [
                'success' => false,
                'message' => $e->getMessage()
            ], 503);

        } catch (\Throwable $e) {

            return $this->json($response, [
                'success' => false,
                'message' => 'No se pudo crear el pedido'
            ], 500);
        }
    }


	public function update(Request $request, Response $response, array $args): Response
	{
		$pedido = Pedido::with('detalles')->find($args['id']);

		if (!$pedido) {
			return $this->json($response, [
				'success' => false,
				'message' => 'Pedido no encontrado'
			], 404);
		}

		// Solo se pueden editar pedidos pendientes.
		if ($pedido->estado !== 'pendiente') {
			return $this->json($response, [
				'success' => false,
				'message' => 'Solo se pueden editar pedidos pendientes'
			], 409);
		}

		$data = (array) $request->getParsedBody();

		$required = ['mesa_id', 'fecha', 'hora', 'productos'];

		foreach ($required as $field) {
			if (!isset($data[$field]) || $data[$field] === '') {
				return $this->json($response, [
					'success' => false,
					'message' => "El campo {$field} es obligatorio"
				], 422);
			}
		}

		if (!is_array($data['productos']) || count($data['productos']) === 0) {
			return $this->json($response, [
				'success' => false,
				'message' => 'El pedido debe contener al menos un producto'
			], 422);
		}

		$fecha = \DateTime::createFromFormat('!Y-m-d', $data['fecha']);

		if (!$fecha || $fecha->format('Y-m-d') !== $data['fecha']) {
			return $this->json($response, [
				'success' => false,
				'message' => 'Fecha inválida'
			], 422);
		}

		$hora = \DateTime::createFromFormat('!H:i:s', $data['hora'])
			?: \DateTime::createFromFormat('!H:i', $data['hora']);

		if (!$hora) {
			return $this->json($response, [
				'success' => false,
				'message' => 'Hora inválida'
			], 422);
		}

		$token = $request->getHeaderLine('Authorization');

		try {
			// Verificar mesa en el microservicio de reservas.
			$mesa = $this->externalGet(
				$_ENV['RESERVAS_SERVICE_URL'] ?? 'http://localhost:8002',
				'api/v1/mesas/' . (int) $data['mesa_id'],
				$token
			);

			if (
			!is_array($mesa) ||
				(
					($mesa['estado'] ?? null) !== 'disponible' &&
					(int) $pedido->mesa_id !== (int) $data['mesa_id']
				)
			) {
				return $this->json($response, [
					'success' => false,
					'message' => 'La mesa no está disponible'
				], 409);
			}

			$detalles = [];
			$subtotal = 0;

			// Consultar nuevamente los productos y sus precios.
			foreach ($data['productos'] as $item) {
				if (
					!isset($item['producto_id'], $item['cantidad']) ||
					!is_numeric($item['producto_id']) ||
					!is_numeric($item['cantidad']) ||
					(int) $item['cantidad'] < 1
				) {
					return $this->json($response, [
						'success' => false,
						'message' => 'Producto o cantidad inválida'
					], 422);
				}

				$producto = $this->externalGet(
					$_ENV['PRODUCTOS_SERVICE_URL'] ?? 'http://localhost:8003',
					'api/v1/productos/' . (int) $item['producto_id'],
					$token
				);

				if (
					!is_array($producto) ||
					empty($producto['disponible'])
				) {
					return $this->json($response, [
						'success' => false,
						'message' => 'Uno de los productos no está disponible'
					], 409);
				}

				$cantidad = (int) $item['cantidad'];
				$precio = (float) $producto['precio'];

				$lineSubtotal = round($cantidad * $precio, 2);
				$subtotal += $lineSubtotal;

				$detalles[] = [
					'producto_id' => $producto['id'],
					'nombre_producto' => $producto['nombre'],
					'cantidad' => $cantidad,
					'precio_unitario' => $precio,
					'subtotal' => $lineSubtotal
				];
			}

			$subtotal = round($subtotal, 2);

			// Actualizar pedido y reemplazar sus detalles
			// dentro de una única transacción.
			$pedidoActualizado = Capsule::connection()->transaction(
				function () use ($pedido, $data, $hora, $detalles, $subtotal) {

					$pedido->mesa_id = (int) $data['mesa_id'];
					$pedido->fecha = $data['fecha'];
					$pedido->hora = $hora->format('H:i:s');
					$pedido->subtotal = $subtotal;
					$pedido->total = $subtotal;

					$pedido->save();

					// Eliminar los detalles anteriores.
					$pedido->detalles()->delete();

					// Registrar los nuevos detalles.
					foreach ($detalles as $detalle) {
						$pedido->detalles()->create($detalle);
					}

					return $pedido->load('detalles');
				}
			);

			return $this->json($response, [
				'success' => true,
				'message' => 'Pedido actualizado correctamente',
				'data' => $pedidoActualizado
			]);

		} catch (GuzzleException $e) {
			return $this->json($response, [
				'success' => false,
				'message' => 'No fue posible comunicarse con los microservicios'
			], 503);

		} catch (\RuntimeException $e) {
			return $this->json($response, [
				'success' => false,
				'message' => $e->getMessage()
			], 503);

		} catch (\Throwable $e) {
			return $this->json($response, [
				'success' => false,
				'message' => 'No se pudo actualizar el pedido'
			], 500);
		}
	}

    public function updateStatus(Request $request, Response $response, array $args): Response
    {
        $pedido = Pedido::find($args['id']);

        if (!$pedido) {
            return $this->json($response, [
                'success' => false,
                'message' => 'Pedido no encontrado'
            ], 404);
        }

        $data = (array) $request->getParsedBody();

        $allowed = [
            'pendiente',
            'en_preparacion',
            'entregado',
            'pagado',
            'cancelado'
        ];

        if (!isset($data['estado']) || !in_array($data['estado'], $allowed, true)) {
            return $this->json($response, [
                'success' => false,
                'message' => 'Estado del pedido inválido'
            ], 422);
        }

        $pedido->estado = $data['estado'];
        $pedido->save();

        return $this->json($response, [
            'success' => true,
            'message' => 'Estado actualizado correctamente',
            'data' => $pedido
        ]);
    }

    public function delete(Request $request, Response $response, array $args): Response
    {
        $pedido = Pedido::find($args['id']);

        if (!$pedido) {
            return $this->json($response, [
                'success' => false,
                'message' => 'Pedido no encontrado'
            ], 404);
        }

        if ($pedido->estado !== 'pendiente') {
            return $this->json($response, [
                'success' => false,
                'message' => 'Solo se pueden cancelar pedidos pendientes'
            ], 409);
        }

        $pedido->estado = 'cancelado';
        $pedido->save();

        return $this->json($response, [
            'success' => true,
            'message' => 'Pedido cancelado correctamente'
        ]);
    }
}
