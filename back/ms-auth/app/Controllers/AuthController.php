<?php

namespace App\Controllers;

use App\Models\Usuario;
use Psr\Http\Message\ResponseInterface as Response;
use Psr\Http\Message\ServerRequestInterface as Request;

class AuthController
{
    private function json(
        Response $response,
        array $data,
        int $status = 200
    ): Response {

        $response->getBody()->write(
            json_encode($data, JSON_UNESCAPED_UNICODE)
        );

        return $response
            ->withStatus($status)
            ->withHeader('Content-Type', 'application/json');
    }

    private function getBearerToken(Request $request): ?string
    {
        $header = $request->getHeaderLine('Authorization');

        if (!preg_match('/^Bearer\s+(\S+)$/i', $header, $matches)) {
            return null;
        }

        return $matches[1];
    }

    // LOGIN
    public function login(
        Request $request,
        Response $response
    ): Response {

        $data = (array) $request->getParsedBody();

        $usuario = trim($data['usuario'] ?? '');
        $contrasena = $data['contrasena'] ?? '';

        if ($usuario === '' || $contrasena === '') {
            return $this->json($response, [
                'success' => false,
                'message' => 'Usuario y contraseña son obligatorios'
            ], 400);
        }

        $user = Usuario::where('usuario', $usuario)->first();

        if (
            !$user ||
            $user->estado !== 'activo' ||
            $contrasena !== $user->contrasena
        ) {
            return $this->json($response, [
                'success' => false,
                'message' => 'Credenciales incorrectas o usuario inactivo'
            ], 401);
        }

        // Generar token aleatorio
        $token = bin2hex(random_bytes(32));

        // Guardar hash del token en la columna existente
        $user->token = hash('sha256', $token);
        $user->sesion_activa = true;
        $user->save();

        return $this->json($response, [
            'success' => true,
            'message' => 'Inicio de sesión exitoso',
            'data' => [
                'token' => $token,
                'token_type' => 'Bearer',
                'usuario' => [
                    'id' => $user->id,
                    'nombre' => $user->nombre,
                    'correo' => $user->correo,
                    'usuario' => $user->usuario,
                    'rol' => $user->rol
                ]
            ]
        ]);
    }

    // LOGOUT
    public function logout(
        Request $request,
        Response $response
    ): Response {

        $token = $this->getBearerToken($request);

        if (!$token) {
            return $this->json($response, [
                'success' => false,
                'message' => 'Token no proporcionado'
            ], 401);
        }

        $user = Usuario::where(
            'token',
            hash('sha256', $token)
        )
        ->where('sesion_activa', true)
        ->first();

        if (!$user) {
            return $this->json($response, [
                'success' => false,
                'message' => 'Sesión no válida'
            ], 401);
        }

        $user->token = null;
        $user->sesion_activa = false;
        $user->save();

        return $this->json($response, [
            'success' => true,
            'message' => 'Sesión cerrada correctamente'
        ]);
    }

    // ME
    public function me(
        Request $request,
        Response $response
    ): Response {

        $token = $this->getBearerToken($request);

        $user = $token ? $this->findValidUser($token) : null;

        if (!$user) {
            return $this->json($response, [
                'success' => false,
                'message' => 'Token inválido'
            ], 401);
        }

        return $this->json($response, [
            'success' => true,
            'data' => [
                'id' => $user->id,
                'nombre' => $user->nombre,
                'correo' => $user->correo,
                'usuario' => $user->usuario,
                'rol' => $user->rol
            ]
        ]);
    }

    // VERIFY
    public function verify(
        Request $request,
        Response $response
    ): Response {

        $token = $this->getBearerToken($request);

        $user = $token ? $this->findValidUser($token) : null;

        if (!$user) {
            return $this->json($response, [
                'success' => false,
                'message' => 'Token inválido'
            ], 401);
        }

        return $this->json($response, [
            'success' => true,
            'data' => [
                'id' => $user->id,
                'nombre' => $user->nombre,
                'usuario' => $user->usuario,
                'rol' => $user->rol
            ]
        ]);
    }

    // VALIDAR TOKEN
    private function findValidUser(string $token): ?Usuario
    {
        return Usuario::where(
            'token',
            hash('sha256', $token)
        )
        ->where('sesion_activa', true)
        ->where('estado', 'activo')
        ->first();
    }
}
