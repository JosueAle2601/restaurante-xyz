<?php

namespace App\Middlewares;

use GuzzleHttp\Client;
use GuzzleHttp\Exception\GuzzleException;
use Psr\Http\Message\ResponseInterface;
use Psr\Http\Message\ServerRequestInterface as Request;
use Psr\Http\Server\RequestHandlerInterface as RequestHandler;
use Slim\Psr7\Response;

class AuthMiddleware
{
    public function __invoke(
        Request $request,
        RequestHandler $handler
    ): ResponseInterface {

        // Permitir solicitudes CORS preflight
        if ($request->getMethod() === 'OPTIONS') {
            return $handler->handle($request);
        }

        $authHeader = $request->getHeaderLine('Authorization');

        if (!preg_match('/^Bearer\s+\S+$/i', $authHeader)) {
            return $this->unauthorized();
        }

        $authUrl = rtrim(
            $_ENV['AUTH_SERVICE_URL'] ?? '',
            '/'
        );

        if ($authUrl === '') {
            return $this->serviceUnavailable();
        }

        try {

            $client = new Client([
                'base_uri' => $authUrl,
                'timeout' => 3,
                'connect_timeout' => 2,
                'http_errors' => false
            ]);

            $authResponse = $client->get(
                '/api/v1/auth/verify',
                [
                    'headers' => [
                        'Authorization' => $authHeader,
                        'Accept' => 'application/json'
                    ]
                ]
            );

            if ($authResponse->getStatusCode() === 401) {
                return $this->unauthorized();
            }

            if ($authResponse->getStatusCode() !== 200) {
                return $this->serviceUnavailable();
            }

            $result = json_decode(
                $authResponse->getBody()->getContents(),
                true
            );

            if (
                !is_array($result) ||
                ($result['success'] ?? false) !== true ||
                !isset($result['data']['id'], $result['data']['rol'])
            ) {
                return $this->serviceUnavailable();
            }

            // Compartir los datos del usuario con los controladores
            $request = $request->withAttribute(
                'auth_user',
                $result['data']
            );

            return $handler->handle($request);

        } catch (GuzzleException $e) {

            // Si ms-auth no responde, no se permite el acceso
            return $this->serviceUnavailable();

        } catch (\Throwable $e) {

            return $this->serviceUnavailable();
        }
    }

    private function unauthorized(): ResponseInterface
    {
        $response = new Response();

        $response->getBody()->write(json_encode([
            'success' => false,
            'message' => 'No autorizado. Token inválido o expirado.'
        ]));

        return $response
            ->withStatus(401)
            ->withHeader('Content-Type', 'application/json');
    }

    private function serviceUnavailable(): ResponseInterface
    {
        $response = new Response();

        $response->getBody()->write(json_encode([
            'success' => false,
            'message' => 'No fue posible validar la autenticación.'
        ]));

        return $response
            ->withStatus(503)
            ->withHeader('Content-Type', 'application/json');
    }
}
