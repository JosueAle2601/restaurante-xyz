<?php

namespace App\Middlewares;

use Psr\Http\Message\ServerRequestInterface as Request;
use Psr\Http\Server\RequestHandlerInterface as RequestHandler;
use Slim\Psr7\Response;

class CorsMiddleware
{
    public function __invoke(Request $request, RequestHandler $handler): Response
	{
		$allowedOrigins = array_filter(
			array_map(
				'trim',
				explode(',', $_ENV['CORS_ORIGINS'] ?? '')
			)
		);

		$origin = $request->getHeaderLine('Origin');

		// Diagnóstico temporal
		error_log('Origen recibido: ' . $origin);
		error_log('Orígenes permitidos: ' . json_encode($allowedOrigins));
		error_log('CORS_ORIGINS: ' . ($_ENV['CORS_ORIGINS'] ?? 'NO DEFINIDA'));

		if ($request->getMethod() === 'OPTIONS') {
			$response = new Response(204);
		} else {
			$response = $handler->handle($request);
		}

		if (in_array($origin, $allowedOrigins, true)) {
			$response = $response->withHeader(
				'Access-Control-Allow-Origin',
				$origin
			)->withHeader('Access-Control-Allow-Credentials', 'true')
			->withHeader('Vary', 'Origin');
		}

		return $response
			->withHeader(
				'Access-Control-Allow-Headers',
				'Content-Type, Accept, Authorization, X-Requested-With'
			)
			->withHeader(
				'Access-Control-Allow-Methods',
				'GET, POST, PUT, PATCH, DELETE, OPTIONS'
			);
	}
}
