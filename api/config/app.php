<?php

return [
    'env' => getenv('APP_ENV') ?: 'local',
    'base_url' => getenv('APP_BASE_URL') ?: 'http://127.0.0.1:8081',
    'jwt_secret' => getenv('JWT_SECRET') ?: 'infirmerie-ukag-change-me-in-production-2026',
    'jwt_ttl' => 28800,
    'cors_origins' => [
        'http://localhost:4200',
        'http://127.0.0.1:4200',
        'https://ukaguinee.org',
        'https://www.ukaguinee.org',
        'https://infirmerie.ukaguinee.org',
        'https://infirmerie-ukag.web.app',
    ],
];
