<?php
/**
 * MySQL — XAMPP (local) / cPanel (production)
 * cPanel : créer la base et renseigner l'utilisateur avant mise en ligne.
 */

return [
    'host'     => getenv('DB_HOST') ?: '127.0.0.1',
    'port'     => getenv('DB_PORT') ?: '3306',
    'dbname'   => getenv('DB_NAME') ?: 'infirmerie_ukag',
    'username' => getenv('DB_USER') ?: 'root',
    'password' => getenv('DB_PASS') !== false ? getenv('DB_PASS') : '',
    'charset'  => 'utf8mb4',
];
