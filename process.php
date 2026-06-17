<?php
/**
 * @license Apache-2.0
 * process.php - Back-end Processing Handler
 * This script processes form submissions for donor registration and blood requests,
 * and provides a dynamic JSON API endpoint for Instant Blood Matching.
 */

session_start();

// Include the centralized SQLite connection
require_once __DIR__ . '/db.php';

// Helper function to sanitize user inputs to prevent cross-site scripting (XSS)
function sanitize_input($data) {
    return htmlspecialchars(trim($data), ENT_QUOTES, 'UTF-8');
}

// 0. SIGN UP HANDLER
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['action']) && $_POST['action'] === 'signup') {
    $username = sanitize_input($_POST['username'] ?? '');
    $password = $_POST['password'] ?? '';

    if (empty($username) || empty($password)) {
        header("Location: index.php?status=error&msg=" . urlencode("Username and password are required."));
        exit();
    }

    try {
        $stmt = $pdo->prepare("SELECT id FROM users WHERE LOWER(username) = LOWER(:username)");
        $stmt->execute([':username' => $username]);
        if ($stmt->fetch()) {
            header("Location: index.php?status=error&msg=" . urlencode("Username is already taken."));
            exit();
        }

        $password_hash = password_hash($password, PASSWORD_DEFAULT);
        $stmt = $pdo->prepare("INSERT INTO users (username, password_hash) VALUES (:username, :password_hash)");
        $stmt->execute([
            ':username' => $username,
            ':password_hash' => $password_hash
        ]);

        $_SESSION['user_id'] = $pdo->lastInsertId();
        $_SESSION['username'] = $username;

        header("Location: index.php?status=signup_success");
        exit();
    } catch (PDOException $e) {
        header("Location: index.php?status=error&msg=" . urlencode($e->getMessage()));
        exit();
    }
}

// 0.1 LOGIN HANDLER
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['action']) && $_POST['action'] === 'login') {
    $username = sanitize_input($_POST['username'] ?? '');
    $password = $_POST['password'] ?? '';

    if (empty($username) || empty($password)) {
        header("Location: index.php?status=error&msg=" . urlencode("Username and password are required."));
        exit();
    }

    try {
        $stmt = $pdo->prepare("SELECT * FROM users WHERE LOWER(username) = LOWER(:username)");
        $stmt->execute([':username' => $username]);
        $user = $stmt->fetch(PDO::FETCH_ASSOC);

        if ($user && password_verify($password, $user['password_hash'])) {
            $_SESSION['user_id'] = $user['id'];
            $_SESSION['username'] = $user['username'];
            header("Location: index.php?status=login_success");
            exit();
        } else {
            header("Location: index.php?status=error&msg=" . urlencode("Invalid username or password."));
            exit();
        }
    } catch (PDOException $e) {
        header("Location: index.php?status=error&msg=" . urlencode($e->getMessage()));
        exit();
    }
}

// 0.2 LOGOUT HANDLER
if (isset($_GET['action']) && $_GET['action'] === 'logout') {
    session_destroy();
    header("Location: index.php?status=logout_success");
    exit();
}

// 1. BACK-END LOGIC FOR REGISTERING A DONOR
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['action']) && $_POST['action'] === 'register_donor') {
    // Collect and sanitize user inputs
    $name = sanitize_input($_POST['name'] ?? '');
    $blood_group = sanitize_input($_POST['blood_group'] ?? '');
    $contact = sanitize_input($_POST['contact'] ?? '');
    $location = sanitize_input($_POST['location'] ?? '');

    // Validate inputs
    if (empty($name) || empty($blood_group) || empty($contact) || empty($location)) {
        header("Location: index.php?status=error&msg=" . urlencode("All fields are required."));
        exit();
    }

    try {
        // Secure, injection-safe SQL statement using PDO Prepared Statements
        $stmt = $pdo->prepare("INSERT INTO donors (name, blood_group, contact, location) VALUES (:name, :blood_group, :contact, :location)");
        $stmt->execute([
            ':name' => $name,
            ':blood_group' => $blood_group,
            ':contact' => $contact,
            ':location' => $location
        ]);

        // Redirect back with a success message
        header("Location: index.php?status=donor_success");
        exit();
    } catch (PDOException $e) {
        header("Location: index.php?status=error&msg=" . urlencode($e->getMessage()));
        exit();
    }
}

// 2. BACK-END LOGIC FOR ADDING AN EMERGENCY BLOOD REQUEST
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['action']) && $_POST['action'] === 'add_request') {
    // Collect and sanitize patient/hospital inputs
    $patient_name = sanitize_input($_POST['patient_name'] ?? '');
    $blood_group = sanitize_input($_POST['blood_group'] ?? '');
    $contact = sanitize_input($_POST['contact'] ?? '');
    $location = sanitize_input($_POST['location'] ?? '');

    // Validate inputs
    if (empty($patient_name) || empty($blood_group) || empty($contact) || empty($location)) {
        header("Location: index.php?status=error&msg=" . urlencode("All fields are required."));
        exit();
    }

    try {
        // Secure, injection-safe prepared statement to insert into requests
        $stmt = $pdo->prepare("INSERT INTO requests (patient_name, blood_group, contact, location) VALUES (:patient_name, :blood_group, :contact, :location)");
        $stmt->execute([
            ':patient_name' => $patient_name,
            ':blood_group' => $blood_group,
            ':contact' => $contact,
            ':location' => $location
        ]);

        // Redirect back with success indicator
        header("Location: index.php?status=request_success");
        exit();
    } catch (PDOException $e) {
        header("Location: index.php?status=error&msg=" . urlencode($e->getMessage()));
        exit();
    }
}

// 3. SECURE ENDPOINT: INSTANT MATCHING DYNAMIC API (GET REQUESTS)
// This enables dynamic JavaScript/AJAX fetch without full page reloads!
if ($_SERVER['REQUEST_METHOD'] === 'GET' && isset($_GET['action']) && $_GET['action'] === 'get_matches') {
    header('Content-Type: application/json');
    
    $blood_group = sanitize_input($_GET['blood_group'] ?? '');
    $location = sanitize_input($_GET['location'] ?? '');

    try {
        // Build query dynamically based on filters
        $sql = "SELECT id, name, blood_group, contact, location, created_at FROM donors WHERE 1=1";
        $params = [];

        if (!empty($blood_group)) {
            $sql .= " AND blood_group = :blood_group";
            $params[':blood_group'] = $blood_group;
        }

        if (!empty($location)) {
            // Use LIKE with wildcards for broader, flexible location searching
            $sql .= " AND location LIKE :location";
            $params[':location'] = '%' . $location . '%';
        }

        // Sort by newly created donors first
        $sql .= " ORDER BY created_at DESC";

        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);
        $matches = $stmt->fetchAll(PDO::FETCH_ASSOC);

        // Output matching donor list as JSON
        echo json_encode([
            'success' => true,
            'count' => count($matches),
            'data' => $matches
        ]);
        exit();
    } catch (PDOException $e) {
        echo json_encode([
            'success' => false,
            'message' => $e->getMessage()
        ]);
        exit();
    }
}

// Fallback or Direct Access safety
header("Location: index.php");
exit();
?>
