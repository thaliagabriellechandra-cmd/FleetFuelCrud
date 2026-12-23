<?php
mysqli_report(MYSQLI_REPORT_ERROR | MYSQLI_REPORT_STRICT);
$host = getenv('DB_HOST') ?: (getenv('TIDB_HOST') ?: 'localhost');
$port = (int)(getenv('DB_PORT') ?: (getenv('TIDB_PORT') ?: 3306));
$username = getenv('DB_USER') ?: (getenv('TIDB_USER') ?: 'root');
$password = getenv('DB_PASSWORD') ?: (getenv('TIDB_PASSWORD') ?: '');
$database = getenv('DB_NAME') ?: (getenv('TIDB_DATABASE') ?: 'fleetfuel_db');

try {
    $conn = new mysqli($host, $username, $password, $database, $port);
    $conn->set_charset('utf8mb4');
} catch (Throwable $e) {
    http_response_code(500);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['success' => false, 'message' => 'Database connection failed. Check XAMPP and config/database.php.']);
    exit;
}
