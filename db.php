<?php
/**
 * @license Apache-2.0
 * db.php - Centralized MySQL Database Connector
 * Connects to local MySQL (e.g., standard XAMPP or university rigs) and
 * automatically initializes the database and table schemas so it works out-of-the-box.
 * Works seamlessly with phpMyAdmin.
 */

// Centralized MySQL Connection parameters (standard XAMPP defaults)
$host = 'localhost';
$username = 'root';
$password = ''; // Default XAMPP/WAMP MySQL password is empty
$db_name = 'blood_donation_db';

try {
    // 1. Establish initial connection to MySQL server without selecting DB first
    // This allows us to auto-create the database if it doesn't exist yet!
    $pdo = new PDO("mysql:host=$host", $username, $password);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);

    // 2. Automatically create the database in phpMyAdmin if it does not exist
    $pdo->exec("CREATE DATABASE IF NOT EXISTS `$db_name` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;");

    // 3. Connect/select the initialized database
    $pdo->exec("USE `$db_name`;");

    // 4. Create the 'donors' table for phpMyAdmin
    $create_donors_table = "
        CREATE TABLE IF NOT EXISTS donors (
            id INT AUTO_INCREMENT PRIMARY KEY,
            name VARCHAR(120) NOT NULL,
            blood_group VARCHAR(10) NOT NULL,
            contact VARCHAR(30) NOT NULL,
            location VARCHAR(120) NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    ";
    $pdo->exec($create_donors_table);

    // 5. Create the 'requests' table for phpMyAdmin
    $create_requests_table = "
        CREATE TABLE IF NOT EXISTS requests (
            id INT AUTO_INCREMENT PRIMARY KEY,
            patient_name VARCHAR(120) NOT NULL,
            blood_group VARCHAR(10) NOT NULL,
            contact VARCHAR(30) NOT NULL,
            location VARCHAR(120) NOT NULL,
            status VARCHAR(20) DEFAULT 'Pending',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    ";
    $pdo->exec($create_requests_table);

    // 6. Create the 'users' table for user authentication
    $create_users_table = "
        CREATE TABLE IF NOT EXISTS users (
            id INT AUTO_INCREMENT PRIMARY KEY,
            username VARCHAR(50) UNIQUE NOT NULL,
            password_hash VARCHAR(255) NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    ";
    $pdo->exec($create_users_table);

} catch (PDOException $e) {
    // If the database connection fails, output a useful presentation instruction notice!
    echo "<div style='background:#fef2f2; border:1px solid #fee2e2; padding:30px; border-radius:12px; font-family:sans-serif; max-width:600px; margin:40px auto; color:#991b1b;'>";
    echo "<h2 style='margin-bottom:10px;'>MySQL Connection Alert</h2>";
    echo "<p style='font-size:14px; line-height:1.6;'>Could not connect to the local MySQL server. To present this successfully in your university local environment:</p>";
    echo "<ul style='margin-top:10px; font-size:13px; line-height:1.6;'>";
    echo "<li><strong>Step 1:</strong> Make sure <strong>XAMPP / WAMP / MAMP</strong> is installed and running on your laptop.</li>";
    echo "<li><strong>Step 2:</strong> Ensure BOTH the <strong>Apache Server</strong> and <strong>MySQL Database</strong> modules are turned <strong>ON</strong>.</li>";
    echo "<li><strong>Step 3:</strong> If your phpMyAdmin uses a custom username/password, open <code>db.php</code> in a text editor and update the <code>\$username</code> and <code>\$password</code> variables at the top of the file!</li>";
    echo "</ul>";
    echo "<div style='margin-top:20px; font-size:11px; color:#cf8282; font-family:monospace;'>Original Error: " . htmlspecialchars($e->getMessage()) . "</div>";
    echo "</div>";
    exit();
}
?>
