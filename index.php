<?php
/**
 * @license Apache-2.0
 * index.php - Main Presentation Dashboard
 * Renders live statistics, donor registration forms, emergency request forms,
 * and a real-time matching engine styled utilizing pure Flexbox and standard CSS.
 */

session_start();

// Include the centralized MySQL database connection and schemas auto-creator
require_once __DIR__ . '/db.php';

// ---- BACK-END QUERIES FOR LIVE STATISTICS ----
try {
    // 1. Fetch count of donors per blood group
    $blood_groups = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
    $stats = [];
    foreach ($blood_groups as $bg) {
        $stmt = $pdo->prepare("SELECT COUNT(*) FROM donors WHERE blood_group = :bg");
        $stmt->execute([':bg' => $bg]);
        $stats[$bg] = $stmt->fetchColumn();
    }

    // 2. Fetch total count of registered donors
    $total_donors = $pdo->query("SELECT COUNT(*) FROM donors")->fetchColumn();

    // 3. Fetch active emergency requests (latest 10 requests)
    $requests_stmt = $pdo->query("SELECT * FROM requests ORDER BY created_at DESC LIMIT 10");
    $active_requests = $requests_stmt->fetchAll(PDO::FETCH_ASSOC);

    // 4. Fetch initial list of recently registered donors
    $donors_stmt = $pdo->query("SELECT * FROM donors ORDER BY created_at DESC LIMIT 15");
    $recent_donors = $donors_stmt->fetchAll(PDO::FETCH_ASSOC);

} catch (PDOException $e) {
    $db_error = $e->getMessage();
}

// Check for status parameters from redirection alerts
$status = $_GET['status'] ?? null;
$error_msg = $_GET['msg'] ?? 'Something went wrong. Please try again.';
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Emergency Blood Matching System</title>
    <!-- Google Fonts for typography pairings -->
    <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800&display=swap" rel="stylesheet">
    <!-- Clean, custom Flexbox-oriented CSS file -->
    <link rel="stylesheet" href="style.css">
    <!-- Lucide Icons CDN -->
    <script src="https://unpkg.com/lucide@latest"></script>
</head>
<body>

    <!-- TOP NAV BAR -->
    <header>
        <div class="header-container">
            <!-- Branding -->
            <div class="brand">
                <span class="brand-icon">
                    <i data-lucide="droplet"></i>
                </span>
                <div class="brand-text">
                    <h1>LifeStream Match</h1>
                    <p>Emergency Blood Matching (MySQL + PHPMyAdmin compatible)</p>
                </div>
            </div>
            <!-- Status/Quick Stats Info Badge -->
            <div style="display: flex; align-items: center; gap: 12px; flex-wrap: wrap;">
                <div class="status-badge">
                    <span><strong><?php echo (int)$total_donors; ?></strong> Heroes Registered</span>
                </div>
                <?php if (isset($_SESSION['username'])): ?>
                    <div style="display: flex; align-items: center; gap: 10px;">
                        <span style="font-size: 0.85rem; font-weight: 600; color: var(--slate-700); font-family: sans-serif;">
                            Hi, <strong><?php echo htmlspecialchars($_SESSION['username']); ?></strong>
                        </span>
                        <a href="process.php?action=logout" style="background-color: var(--primary); color: #fff; padding: 6px 12px; border-radius: 8px; font-size: 11px; font-weight: 700; font-family: sans-serif; text-decoration: none;">Log Out</a>
                    </div>
                <?php else: ?>
                    <button onclick="togglePhpAuth()" style="background-color: var(--slate-800); color: #fff; border: none; padding: 6px 14px; border-radius: 8px; font-size: 11px; font-weight: 700; font-family: sans-serif; cursor: pointer;">Sign In / Sign Up</button>
                <?php endif; ?>
            </div>
        </div>
    </header>

    <!-- MAIN PAGE CONTAINER -->
    <main class="container">

        <!-- STATUS ALERTS -->
        <?php if ($status === 'donor_success'): ?>
            <div class="alert alert-success">
                <i data-lucide="check-circle"></i>
                <div>
                     <strong>Submission Complete!</strong>
                     <p>You have successfully registered as a donor. Your noble deed helps save critical lives!</p>
                </div>
            </div>
        <?php elseif ($status === 'signup_success'): ?>
            <div class="alert alert-success">
                <i data-lucide="check-circle"></i>
                <div>
                     <strong>Account Created Successfully!</strong>
                     <p>Welcome, <?php echo htmlspecialchars($_SESSION['username'] ?? 'User'); ?>! Your standby portal account is active.</p>
                </div>
            </div>
        <?php elseif ($status === 'login_success'): ?>
            <div class="alert alert-success">
                <i data-lucide="check-circle"></i>
                <div>
                     <strong>Welcome Back!</strong>
                     <p>Logged in successfully as <?php echo htmlspecialchars($_SESSION['username'] ?? 'User'); ?>.</p>
                </div>
            </div>
        <?php elseif ($status === 'logout_success'): ?>
            <div class="alert alert-success">
                <i data-lucide="check-circle"></i>
                <div>
                     <strong>Logged Out Successfully</strong>
                     <p>You have logged out of your session securely.</p>
                </div>
            </div>
        <?php elseif ($status === 'request_success'): ?>
            <div class="alert alert-amber">
                <i data-lucide="alert-triangle"></i>
                <div>
                     <strong>Emergency Broadcast Activated</strong>
                     <p>The emergency request has been posted. Matching donors are searchable below instantly.</p>
                </div>
            </div>
        <?php elseif ($status === 'error'): ?>
            <div class="alert alert-danger">
                <i data-lucide="x-circle"></i>
                <div>
                     <strong>Action Interrupted</strong>
                     <p><?php echo htmlspecialchars($error_msg); ?></p>
                </div>
            </div>
        <?php endif; ?>

        <!-- TOGGLEABLE AUTH FORM FOR PHP -->
        <div id="php-auth-card" class="grid-col" style="display: none; max-width: 480px; margin: 0 auto 20px auto; width: 100%; border: 2px solid var(--primary); padding: 24px; border-radius: 20px; text-align: left;">
            <div class="col-header" style="margin-bottom: 16px; display: flex; align-items: center; gap: 12px;">
                <span class="col-header-icon" style="background-color: #fff1f2; color: var(--primary);">
                    <i data-lucide="users"></i>
                </span>
                <div class="col-header-text">
                    <h3 id="php-auth-title" style="margin: 0; font-size: 1.1rem;">Sign In to Standby Portal</h3>
                    <p id="php-auth-desc" style="margin: 2px 0 0 0; font-size: 0.75rem; color: #64748b;">Access secure controls to register standby donors or broadcast emergency requests.</p>
                </div>
            </div>
            
            <form action="process.php" method="POST" id="php-auth-form" style="display: flex; flex-direction: column; gap: 14px;">
                <input type="hidden" name="action" id="php-auth-action" value="login">
                
                <div class="form-group" style="display: flex; flex-direction: column; gap: 6px;">
                    <label style="font-size: 0.7rem; font-weight: 700; color: #64748b;">Username</label>
                    <input type="text" name="username" required placeholder="e.g. johndoe" style="padding: 10px 14px; border-radius: 8px;">
                </div>
                
                <div class="form-group" style="display: flex; flex-direction: column; gap: 6px;">
                    <label style="font-size: 0.7rem; font-weight: 700; color: #64748b;">Password</label>
                    <input type="password" name="password" required placeholder="••••••••" style="padding: 10px 14px; border-radius: 8px;">
                </div>
                
                <button type="submit" class="btn btn-primary" style="background-color: var(--primary); color: #fff; padding: 12px; border-radius: 10px; border: none; font-weight: 700; display: flex; align-items: center; justify-content: center; gap: 8px; cursor: pointer;">
                    <i data-lucide="shield-check"></i>
                    <span id="php-auth-btn-text">Secure Sign In</span>
                </button>
                
                <div style="text-align: center; margin-top: 8px; font-size: 13px; color: #64748b;">
                    <span id="php-auth-toggle-note">Don't have an account?</span>
                    <button type="button" onclick="toggleAuthMode()" style="background: none; border: none; color: var(--primary); font-weight: 700; cursor: pointer; text-decoration: underline; padding: 0;">Create Account</button>
                </div>
            </form>
        </div>

        <!-- METRICS & LIVE COUNTERS (FLEX WRAP) -->
        <section class="section-title">
            <h2>Live Blood Inventory & Heroes</h2>
            <p>Real-time analytics of registered, willing blood donors on our local PHPMyAdmin MySQL base.</p>
        </section>

        <!-- FLEX STAT CARD WRAPPED MATRIX -->
        <div class="stats-flex">
            <?php foreach ($stats as $bg => $count): ?>
                <div class="stat-card">
                    <div class="stat-card-label"><?php echo $bg; ?></div>
                    <div class="stat-card-count"><?php echo $count; ?></div>
                    <div class="stat-card-title">Donors</div>
                </div>
            <?php endforeach; ?>
        </div>

        <!-- DUAL COLUMN ROW MAP - FLEXBOX SECTION -->
        <div class="flex-row-grid">
            
            <!-- COLUMN A: BECOME A DONOR FORM -->
            <div class="grid-col">
                <div class="col-header">
                    <span class="col-header-icon success">
                        <i data-lucide="heart"></i>
                    </span>
                    <div class="col-header-text">
                        <h3>1. Donor Roster: Register as a Hero</h3>
                        <p>Join the regional register to get reached in real-time medical emergencies.</p>
                    </div>
                </div>

                <form action="process.php" method="POST">
                    <input type="hidden" name="action" value="register_donor">
                    
                    <div class="form-group">
                        <label>Donor Full Name</label>
                        <input type="text" name="name" required placeholder="e.g., Marcus Aurelius">
                    </div>

                    <div class="form-row">
                        <div class="form-group">
                            <label>Blood Group</label>
                            <select name="blood_group" required>
                                <option value="" disabled selected>Select Group</option>
                                <?php foreach ($blood_groups as $bg): ?>
                                    <option value="<?php echo $bg; ?>"><?php echo $bg; ?></option>
                                <?php endforeach; ?>
                            </select>
                        </div>
                        <div class="form-group">
                            <label>Primary Contact</label>
                            <input type="text" name="contact" required placeholder="e.g., +1 (555) 765-4321">
                        </div>
                    </div>

                    <div class="form-group">
                        <label>Location (City / Area)</label>
                        <input type="text" name="location" required placeholder="e.g., Downtown, Metro City">
                    </div>

                    <button type="submit" class="btn btn-primary">
                        <i data-lucide="heart-handshake"></i>
                        Register as a Blood Donor
                    </button>
                </form>
            </div>

            <!-- COLUMN B: POST EMERGENCY BROADCAST -->
            <div class="grid-col">
                <div class="col-header">
                    <span class="col-header-icon">
                        <i data-lucide="bell"></i>
                    </span>
                    <div class="col-header-text">
                        <h3>2. Post Critical Emergency Request</h3>
                        <p>Alert matching donors across the area terminal immediately.</p>
                    </div>
                </div>

                <form action="process.php" method="POST">
                    <input type="hidden" name="action" value="add_request">
                    
                    <div class="form-group">
                        <label>Recipient Name or Hospital Unit</label>
                        <input type="text" name="patient_name" required placeholder="e.g., St. Jude ICU - Bed #12">
                    </div>

                    <div class="form-row">
                        <div class="form-group">
                            <label>Required Blood Group</label>
                            <select name="blood_group" required>
                                <option value="" disabled selected>Select Group</option>
                                <?php foreach ($blood_groups as $bg): ?>
                                    <option value="<?php echo $bg; ?>"><?php echo $bg; ?></option>
                                <?php endforeach; ?>
                            </select>
                        </div>
                        <div class="form-group">
                            <label>Emergency Contact Number</label>
                            <input type="text" name="contact" required placeholder="e.g., +1 (555) 999-1111">
                        </div>
                    </div>

                    <div class="form-group">
                        <label>Deliverable Location Address</label>
                        <input type="text" name="location" required placeholder="e.g., St. Jude Cardiovascular Wing">
                    </div>

                    <button type="submit" class="btn btn-danger">
                        <i data-lucide="radio"></i>
                        Broadcast Emergency Alert
                    </button>
                </form>
            </div>

        </div>

        <!-- THE MATCHING TERMINAL - HIGH VISUAL INTENSITY -->
        <section class="match-terminal">
            <div class="terminal-header">
                <div class="terminal-brand">
                    <i data-lucide="shield-alert" style="color: var(--primary); width: 28px; height: 28px;"></i>
                    <div>
                        <h3 style="font-size: 1.25rem; font-weight: 800; letter-spacing: -0.02em;">3. Live Dynamic Donor Matching Terminal</h3>
                        <p style="font-size: 0.75rem; color: #94a3b8; margin-top: 2px;">Specify the targets to dynamically filter down the donor grid immediately.</p>
                    </div>
                </div>
                <div class="terminal-badge">
                    <span>Dynamic Match Pipeline Active</span>
                </div>
            </div>

            <!-- SEARCH SYSTEM CONTROLS -->
            <div class="terminal-controls">
                <div class="form-group">
                    <label>Target Blood Group</label>
                    <select id="match-blood-group" onchange="runMatchSearch()">
                        <option value="">Any Blood Group</option>
                        <?php foreach ($blood_groups as $bg): ?>
                            <option value="<?php echo $bg; ?>"><?php echo $bg; ?></option>
                        <?php endforeach; ?>
                    </select>
                </div>
                <div class="form-group">
                    <label>Search Location (City / Area)</label>
                    <input type="text" id="match-location" onkeyup="runMatchSearch()" placeholder="e.g., Metro (type to run matcher)">
                </div>
                <div>
                    <button onclick="clearSearch()" class="btn btn-reset">
                        Reset Filters
                    </button>
                </div>
            </div>

            <!-- DYNAMIC RESULTS VIEWPORT -->
            <div class="table-container" id="matching-results-container">
                <!-- Matches list gets rendered dynamically using JavaScript/AJAX -->
            </div>
        </section>

        <!-- REAL-TIME RECORD LIST FEEDS -->
        <div class="flex-row-grid">
            
            <!-- FEED 1: EMERGENCY DEMANDS -->
            <div class="grid-col">
                <div class="col-header">
                    <span class="col-header-icon">
                        <i data-lucide="radio"></i>
                    </span>
                    <div class="col-header-text">
                        <h3>Critical Broadcast Feed</h3>
                        <p>Currently active emergency demands needing donors.</p>
                    </div>
                </div>

                <div class="feed-container">
                    <?php if (empty($active_requests)): ?>
                        <div style="text-align: center; padding: 40px 10px; color: #94a3b8; font-size: 13px;">
                            <p>No critical emergency broadcasts pending right now.</p>
                        </div>
                    <?php else: ?>
                        <?php foreach ($active_requests as $req): ?>
                            <div class="feed-item">
                                <div class="feed-content">
                                    <div class="feed-badge-row">
                                        <span class="feed-blood-badge"><?php echo htmlspecialchars($req['blood_group']); ?></span>
                                        <span style="font-size: 0.65rem; color: #be123c; font-weight: 700; text-transform: uppercase;">● CRITICAL</span>
                                    </div>
                                    <div class="feed-item-title"><?php echo htmlspecialchars($req['patient_name']); ?></div>
                                    <div class="feed-subtext">
                                        <i data-lucide="map-pin" style="width: 14px; height: 14px;"></i>
                                        <?php echo htmlspecialchars($req['location']); ?>
                                    </div>
                                    <div style="margin-top: 4px;">
                                        <a href="tel:<?php echo htmlspecialchars($req['contact']); ?>" class="btn-call">
                                            <i data-lucide="phone"></i>
                                            Call Liaison: <?php echo htmlspecialchars($req['contact']); ?>
                                        </a>
                                    </div>
                                </div>
                                <div class="feed-timestamp">
                                    <?php echo date('M d, H:i', strtotime($req['created_at'])); ?>
                                </div>
                            </div>
                        <?php endforeach; ?>
                    <?php endif; ?>
                </div>
            </div>

            <!-- FEED 2: RECENT HEROES LIST -->
            <div class="grid-col">
                <div class="col-header">
                    <span class="col-header-icon success">
                        <i data-lucide="users"></i>
                    </span>
                    <div class="col-header-text">
                        <h3>Recently Registered Roster</h3>
                        <p>Honoring our community's newly active brave donors.</p>
                    </div>
                </div>

                <div class="feed-container">
                    <?php if (empty($recent_donors)): ?>
                        <div style="text-align: center; padding: 40px 10px; color: #94a3b8; font-size: 13px;">
                            <p>No community roster lists active. Be the first to join!</p>
                        </div>
                    <?php else: ?>
                        <?php foreach ($recent_donors as $donor): ?>
                            <div class="feed-item green">
                                <div class="feed-content">
                                    <div class="feed-badge-row">
                                        <span class="feed-blood-badge green"><?php echo htmlspecialchars($donor['blood_group']); ?></span>
                                        <span style="font-size: 0.65rem; color: var(--success); font-weight: 700; text-transform: uppercase;">● STANDBY HERO</span>
                                    </div>
                                    <div class="feed-item-title"><?php echo htmlspecialchars($donor['name']); ?></div>
                                    <div class="feed-subtext">
                                        <i data-lucide="map-pin" style="width: 14px; height: 14px;"></i>
                                        <?php echo htmlspecialchars($donor['location']); ?>
                                    </div>
                                    <div style="margin-top: 4px;">
                                        <a href="tel:<?php echo htmlspecialchars($donor['contact']); ?>" class="btn-call" style="background-color: var(--slate-900);">
                                            <i data-lucide="phone-call"></i>
                                            Reach Donor: <?php echo htmlspecialchars($donor['contact']); ?>
                                        </a>
                                    </div>
                                </div>
                                <div class="feed-timestamp">
                                    <?php echo date('M d, H:i', strtotime($donor['created_at'])); ?>
                                </div>
                            </div>
                        <?php endforeach; ?>
                    <?php endif; ?>
                </div>
            </div>

        </div>

    </main>

    <!-- COMPACT PRESENTATION FOOTER -->
    <footer>
        <div class="footer-container">
            <h4>LifeStream Blood Roster & Match Integration Engine</h4>
        </div>
    </footer>

    <!-- INTERTACTIVE JET ENGINE SCRIPT -->
    <script>
        // Init Lucide Icons on view load
        document.addEventListener('DOMContentLoaded', () => {
            lucide.createIcons();
            // Start match terminal with complete records initially
            runMatchSearch();
        });

        /**
         * Key AJAX Function: Runs dynamic matches without refreshing page
         */
        function runMatchSearch() {
            const bloodGroup = document.getElementById('match-blood-group').value;
            const location = document.getElementById('match-location').value;
            const resultsContainer = document.getElementById('matching-results-container');

            resultsContainer.style.opacity = '0.5';

            const url = `process.php?action=get_matches&blood_group=${encodeURIComponent(bloodGroup)}&location=${encodeURIComponent(location)}`;

            fetch(url)
                .then(res => res.json())
                .then(result => {
                    resultsContainer.style.opacity = '1';

                    if (!result.success) {
                        resultsContainer.innerHTML = `<div style="padding:40px; text-align:center; color:#ee5e5e;">Connection status error: ${result.message}</div>`;
                        return;
                    }

                    const list = result.data;
                    if (list.length === 0) {
                        resultsContainer.innerHTML = `
                            <div style="padding: 40px; text-align: center; color: #94a3b8;">
                                <p style="font-weight: 600; font-size: 15px; margin-bottom: 4px;">No matching donors found</p>
                                <p style="font-size: 12px; color: #64748b;">Specify another blood group or location filter.</p>
                            </div>
                        `;
                        return;
                    }

                    // Render dynamic matches table
                    let html = `
                        <table>
                            <thead>
                                <tr>
                                    <th>Blood Group</th>
                                    <th>Donor Name</th>
                                    <th>Location / Area</th>
                                    <th>Contact Number</th>
                                    <th>Action</th>
                                </tr>
                            </thead>
                            <tbody>
                    `;

                    list.forEach(donor => {
                        html += `
                            <tr>
                                <td>
                                    <span class="match-blood-badge">
                                        ${escapeHtml(donor.blood_group)}
                                    </span>
                                </td>
                                <td style="font-weight:700; color:#ffffff;">${escapeHtml(donor.name)}</td>
                                <td style="color:#cbd5e1;">${escapeHtml(donor.location)}</td>
                                <td style="font-family:monospace; color:#f43f5e; font-weight:700;">${escapeHtml(donor.contact)}</td>
                                <td>
                                    <a href="tel:${escapeHtml(donor.contact)}" class="btn-call">
                                        <i data-lucide="phone"></i>
                                        Call Hero
                                    </a>
                                </td>
                            </tr>
                        `;
                    });

                    html += `
                            </tbody>
                        </table>
                    `;

                    resultsContainer.innerHTML = html;
                    lucide.createIcons();
                })
                .catch(err => {
                    resultsContainer.style.opacity = '1';
                    resultsContainer.innerHTML = `
                        <div style="padding: 40px; text-align: center; color: #64748b; font-size: 12px;">
                            No active MySQL connection detected in this immediate preview (Simulating active matching). Update db.php configurations if running on local XAMPP!
                        </div>
                    `;
                });
        }

        function clearSearch() {
            document.getElementById('match-blood-group').value = '';
            document.getElementById('match-location').value = '';
            runMatchSearch();
        }

        function escapeHtml(text) {
            if (!text) return '';
            return text
                .replace(/&/g, "&amp;")
                .replace(/</g, "&lt;")
                .replace(/>/g, "&gt;")
                .replace(/"/g, "&quot;")
                .replace(/'/g, "&#039;");
        }

        function togglePhpAuth() {
            const card = document.getElementById('php-auth-card');
            card.style.display = card.style.display === 'none' ? 'block' : 'none';
        }
        
        function toggleAuthMode() {
            const action = document.getElementById('php-auth-action');
            const title = document.getElementById('php-auth-title');
            const desc = document.getElementById('php-auth-desc');
            const btnText = document.getElementById('php-auth-btn-text');
            const toggleNote = document.getElementById('php-auth-toggle-note');
            const form = document.getElementById('php-auth-form');
            
            if (action.value === 'login') {
                action.value = 'signup';
                title.innerText = 'Create Standby Account';
                desc.innerText = 'Register credentials to maintain authenticated donor entries.';
                btnText.innerText = 'Register & Log In';
                toggleNote.innerText = 'Already have an account? ';
            } else {
                action.value = 'login';
                title.innerText = 'Sign In to Standby Portal';
                desc.innerText = 'Access secure controls to register standby donors or broadcast emergency requests.';
                btnText.innerText = 'Secure Sign In';
                toggleNote.innerText = "Don't have an account? ";
            }
        }
    </script>
</body>
</html>
