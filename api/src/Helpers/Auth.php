<?php

namespace App\Helpers;

class Auth
{
    private static ?array $user = null;

    public static function mapUser(array $row): array
    {
        return [
            'id' => (string) $row['id'],
            'nom' => $row['nom'] ?? '',
            'prenom' => $row['prenom'] ?? '',
            'email' => $row['email'] ?? '',
            'contact' => $row['contact'] ?? '',
            'genre' => $row['genre'] ?? '',
            'matricule' => $row['matricule'] ?? '',
            'typeCompte' => $row['type_compte'] ?? '',
            'status' => $row['status'] ?? 'Actif',
            'dateInscription' => $row['date_inscription'] ?? '',
            'password' => '',
        ];
    }

    public static function attempt(string $email, string $password): ?array
    {
        $stmt = Database::connection()->prepare(
            'SELECT * FROM users WHERE email = ? LIMIT 1'
        );
        $stmt->execute([strtolower(trim($email))]);
        $user = $stmt->fetch();
        if (!$user || !password_verify($password, $user['password_hash'])) {
            return null;
        }
        unset($user['password_hash']);
        return $user;
    }

    public static function issueToken(array $user): string
    {
        $app = require __DIR__ . '/../../config/app.php';
        return Jwt::encode([
            'sub' => (string) $user['id'],
            'email' => $user['email'],
            'role' => $user['type_compte'] ?? null,
        ], $app['jwt_secret'], (int) $app['jwt_ttl']);
    }

    public static function requireAuth(): array
    {
        if (self::$user) {
            return self::$user;
        }
        $app = require __DIR__ . '/../../config/app.php';
        $token = Request::bearerToken();
        if (!$token) {
            Response::error('Non authentifié', 401);
        }
        $payload = Jwt::decode($token, $app['jwt_secret']);
        if (!$payload || empty($payload['sub'])) {
            Response::error('Token invalide ou expiré', 401);
        }
        $stmt = Database::connection()->prepare('SELECT * FROM users WHERE id = ? LIMIT 1');
        $stmt->execute([(string) $payload['sub']]);
        $user = $stmt->fetch();
        if (!$user) {
            Response::error('Utilisateur introuvable', 401);
        }
        unset($user['password_hash']);
        self::$user = $user;
        return $user;
    }
}
