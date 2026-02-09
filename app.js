/**
 * Dhapli Dhak Protector - PWA JavaScript
 * Complete rewrite with all features working
 */

// ========================================
// GLOBAL STATE
// ========================================

let motionEnabled = false;
let lastAlertTime = 0;
const ALERT_COOLDOWN = 3000;
const RISK_THRESHOLD = 12;

// ========================================
// DATA STORAGE
// ========================================

function getIncidents() {
    const incidents = localStorage.getItem('incidents');
    return incidents ? JSON.parse(incidents) : [];
}

function saveIncidentToStorage(incident) {
    const incidents = getIncidents();
    incidents.unshift(incident);
    localStorage.setItem('incidents', JSON.stringify(incidents));
}

function getSettings() {
    const settings = localStorage.getItem('settings');
    return settings ? JSON.parse(settings) : {
        vibrationEnabled: true,
        vibrationIntensity: 2,
        reminderTimes: [] // Array of {hour, minute} objects
    };
}

function saveSettings(settings) {
    localStorage.setItem('settings', JSON.stringify(settings));
    scheduleAllReminders();
}

// ========================================
// STREAK CALCULATION
// ========================================

function calculateStreak() {
    const incidents = getIncidents();
    
    if (incidents.length === 0) {
        return 0;
    }
    
    const lastIncident = incidents[0];
    const now = new Date().getTime();
    const daysPassed = Math.floor((now - lastIncident.timestamp) / (1000 * 60 * 60 * 24));
    
    return daysPassed;
}

function updateStreakDisplay() {
    const streak = calculateStreak();
    const totalIncidents = getIncidents().length;
    
    document.getElementById('streakNumber').textContent = streak;
    document.getElementById('totalIncidents').textContent = `Total dhaks: ${totalIncidents}`;
}

// ========================================
// LOG INCIDENT
// ========================================

let selectedLocation = null;
let selectedActivity = null;
let selectedSeverity = null;

const locations = ['Kitchen', 'Van', 'Ups wat', 'Kamre me', 'Other'];
const activities = ['Picking something up', 'Squatting', 'Getting in/out of van', 'Standing up', 'Other'];
const severities = ['Minor', 'Moderate', 'Allah rehm kare'];

function showLogModal() {
    populateOptions('locationOptions', locations, (value) => { selectedLocation = value; });
    populateOptions('activityOptions', activities, (value) => { selectedActivity = value; });
    populateOptions('severityOptions', severities, (value) => { selectedSeverity = value; });
    
    document.getElementById('logModal').style.display = 'block';
    nextStep(1);
}

function closeLogModal() {
    document.getElementById('logModal').style.display = 'none';
    selectedLocation = null;
    selectedActivity = null;
    selectedSeverity = null;
}

function populateOptions(containerId, options, onSelect) {
    const container = document.getElementById(containerId);
    container.innerHTML = '';
    
    options.forEach((option, index) => {
        const div = document.createElement('div');
        div.className = 'radio-option';
        if (index === 0) div.classList.add('selected');
        
        div.innerHTML = `<input type="radio" name="${containerId}" value="${option}" ${index === 0 ? 'checked' : ''}> ${option}`;
        
        div.onclick = () => {
            container.querySelectorAll('.radio-option').forEach(el => el.classList.remove('selected'));
            div.classList.add('selected');
            div.querySelector('input').checked = true;
            onSelect(option);
        };
        
        container.appendChild(div);
    });
    
    onSelect(options[0]);
}

function nextStep(step) {
    document.querySelectorAll('.log-step').forEach(el => el.classList.add('hidden'));
    document.getElementById(`step${step}`).classList.remove('hidden');
}

function saveIncident() {
    const incident = {
        timestamp: new Date().getTime(),
        location: selectedLocation,
        activity: selectedActivity,
        severity: selectedSeverity
    };
    
    saveIncidentToStorage(incident);
    vibrateAlert();
    
    updateStreakDisplay();
    updateRecentIncidents();
    updatePatternStats();
    
    closeLogModal();
    
    alert('Aaaaaa dhaplo wecharo mathlooo 🌻\n\nKhayal sa ganokhieee 🥺🥺🥺🥺');
}

// ========================================
// RECENT INCIDENTS DISPLAY
// ========================================

function updateRecentIncidents() {
    const incidents = getIncidents();
    const container = document.getElementById('recentIncidents');
    
    if (incidents.length === 0) {
        container.innerHTML = '<p style="text-align: center; color: var(--brown-light); padding: 20px;">No dhaks yet, Yayyyy 🥹</p>';
        return;
    }
    
    container.innerHTML = '';
    
    incidents.slice(0, 5).forEach(incident => {
        const date = new Date(incident.timestamp);
        const timeAgo = getTimeAgo(incident.timestamp);
        
        const item = document.createElement('div');
        item.className = 'stat-item';
        item.innerHTML = `
            <div>
                <strong>${incident.location}</strong> - ${incident.activity}<br>
                <small style="color: var(--brown-light);">${timeAgo}</small>
            </div>
            <div style="color: ${getSeverityColor(incident.severity)};">
                ${getSeverityEmoji(incident.severity)}
            </div>
        `;
        container.appendChild(item);
    });
}

function getTimeAgo(timestamp) {
    const now = Date.now();
    const diff = now - timestamp;
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);
    
    if (days > 0) return `${days} day${days > 1 ? 's' : ''} ago`;
    if (hours > 0) return `${hours} hour${hours > 1 ? 's' : ''} ago`;
    if (minutes > 0) return `${minutes} minute${minutes > 1 ? 's' : ''} ago`;
    return 'Just now';
}

function getSeverityColor(severity) {
    if (severity === 'Minor') return '#4CAF50';
    if (severity === 'Moderate') return '#FF9800';
    return '#F44336';
}

function getSeverityEmoji(severity) {
    if (severity === 'Minor') return '😅';
    if (severity === 'Moderate') return '😖';
    return '😭';
}

// ========================================
// PATTERN STATISTICS
// ========================================

function updatePatternStats() {
    const incidents = getIncidents();
    
    // Location stats
    const locationCounts = {};
    const activityCounts = {};
    
    incidents.forEach(incident => {
        locationCounts[incident.location] = (locationCounts[incident.location] || 0) + 1;
        activityCounts[incident.activity] = (activityCounts[incident.activity] || 0) + 1;
    });
    
    // Display location stats
    const locationContainer = document.getElementById('locationStats');
    locationContainer.innerHTML = '';
    
    if (Object.keys(locationCounts).length === 0) {
        locationContainer.innerHTML = '<p style="text-align: center; color: var(--brown-light); padding: 20px;">No data yet</p>';
    } else {
        const sortedLocations = Object.entries(locationCounts).sort((a, b) => b[1] - a[1]);
        sortedLocations.forEach(([location, count]) => {
            const item = document.createElement('div');
            item.className = 'stat-item';
            item.innerHTML = `
                <span>${location}</span>
                <span><strong>${count}</strong> incident${count > 1 ? 's' : ''}</span>
            `;
            locationContainer.appendChild(item);
        });
    }
    
    // Display activity stats
    const activityContainer = document.getElementById('activityStats');
    activityContainer.innerHTML = '';
    
    if (Object.keys(activityCounts).length === 0) {
        activityContainer.innerHTML = '<p style="text-align: center; color: var(--brown-light); padding: 20px;">No data yet</p>';
    } else {
        const sortedActivities = Object.entries(activityCounts).sort((a, b) => b[1] - a[1]);
        sortedActivities.forEach(([activity, count]) => {
            const item = document.createElement('div');
            item.className = 'stat-item';
            item.innerHTML = `
                <span>${activity}</span>
                <span><strong>${count}</strong> time${count > 1 ? 's' : ''}</span>
            `;
            activityContainer.appendChild(item);
        });
    }
}

// ========================================
// VIBRATION
// ========================================

function vibrateAlert(duration) {
    const settings = getSettings();
    
    if (!settings.vibrationEnabled) return;
    if (!navigator.vibrate) return;
    
    const baseDuration = duration || 200;
    const intensityMultiplier = parseInt(settings.vibrationIntensity);
    const finalDuration = baseDuration * intensityMultiplier;
    
    navigator.vibrate(finalDuration);
}

// ========================================
// TAB NAVIGATION
// ========================================

function switchTab(tabName, event) {
    // Remove active from all tabs
    document.querySelectorAll('.tab').forEach(tab => tab.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(content => content.classList.remove('active'));
    
    // Add active to selected
    if (event) event.target.classList.add('active');
    
    // Show content
    if (tabName === 'home') {
        document.getElementById('homeTab').classList.add('active');
        if (!event) document.querySelector('.tab').classList.add('active');
    } else if (tabName === 'patterns') {
        document.getElementById('patternsTab').classList.add('active');
    } else if (tabName === 'settings') {
        document.getElementById('settingsTab').classList.add('active');
    }
}

// ========================================
// SETTINGS
// ========================================

function loadSettings() {
    const settings = getSettings();
    
    document.getElementById('vibrationToggle').checked = settings.vibrationEnabled;
    document.getElementById('vibrationIntensity').value = settings.vibrationIntensity;
    
    displayReminderTimes();
}

function saveSettingsFromUI() {
    const settings = {
        vibrationEnabled: document.getElementById('vibrationToggle').checked,
        vibrationIntensity: document.getElementById('vibrationIntensity').value,
        reminderTimes: getSettings().reminderTimes // Keep existing reminder times
    };
    
    saveSettings(settings);
}

// ========================================
// CUSTOM TIME REMINDERS
// ========================================

let reminderIntervals = [];

function displayReminderTimes() {
    const settings = getSettings();
    const container = document.getElementById('reminderTimesList');
    container.innerHTML = '';
    
    if (settings.reminderTimes.length === 0) {
        container.innerHTML = '<p style="text-align: center; color: var(--brown-light); padding: 10px;">No reminder times set</p>';
        return;
    }
    
    settings.reminderTimes.forEach((time, index) => {
        const div = document.createElement('div');
        div.className = 'reminder-time-item';
        div.innerHTML = `
            <span>${formatTime(time.hour, time.minute)}</span>
            <button onclick="deleteReminderTime(${index})" style="background: #f44336; color: white; border: none; padding: 5px 10px; border-radius: 5px; cursor: pointer;">Delete</button>
        `;
        container.appendChild(div);
    });
}

function formatTime(hour, minute) {
    const h = hour % 12 || 12;
    const m = minute.toString().padStart(2, '0');
    const ampm = hour >= 12 ? 'PM' : 'AM';
    return `${h}:${m} ${ampm}`;
}

function addReminderTime() {
    const hourInput = document.getElementById('reminderHour');
    const minuteInput = document.getElementById('reminderMinute');
    const amPmInput = document.getElementById('reminderAmPm');
    
    let hour = parseInt(hourInput.value);
    const minute = parseInt(minuteInput.value);
    const amPm = amPmInput.value;
    
    if (isNaN(hour) || isNaN(minute) || hour < 1 || hour > 12 || minute < 0 || minute > 59) {
        alert('Please enter valid time (Hour: 1-12, Minute: 0-59)');
        return;
    }
    
    // Convert to 24-hour format for storage
    if (amPm === 'PM' && hour !== 12) {
        hour += 12;
    } else if (amPm === 'AM' && hour === 12) {
        hour = 0;
    }
    
    const settings = getSettings();
    
    // Check if time already exists
    const exists = settings.reminderTimes.some(t => t.hour === hour && t.minute === minute);
    if (exists) {
        alert('Iho time pehree add theyal aa 🥹');
        return;
    }
    
    // Request notification permission if this is the first reminder
    if (settings.reminderTimes.length === 0) {
        requestNotificationPermission();
    }
    
    settings.reminderTimes.push({ hour, minute });
    settings.reminderTimes.sort((a, b) => {
        if (a.hour !== b.hour) return a.hour - b.hour;
        return a.minute - b.minute;
    });
    
    saveSettings(settings);
    displayReminderTimes();
    
    // Clear inputs
    hourInput.value = '';
    minuteInput.value = '';
    amPmInput.value = 'AM';
    
    alert(`Reminder set for ${formatTime(hour, minute)} ✅`);
}

function deleteReminderTime(index) {
    const settings = getSettings();
    settings.reminderTimes.splice(index, 1);
    saveSettings(settings);
    displayReminderTimes();
}

function scheduleAllReminders() {
    // Clear existing intervals
    reminderIntervals.forEach(interval => clearInterval(interval));
    reminderIntervals = [];
    
    const settings = getSettings();
    
    if (settings.reminderTimes.length === 0) {
        console.log('No reminders to schedule');
        return; // No reminders to schedule
    }
    
    console.log('Scheduling reminders:', settings.reminderTimes);
    
    // Check every second for reminder times
    const checkInterval = setInterval(() => {
        const now = new Date();
        const currentHour = now.getHours();
        const currentMinute = now.getMinutes();
        const currentSecond = now.getSeconds();
        
        // Only trigger on the first two seconds of the minute to avoid multiple triggers
        if (currentSecond === 0 || currentSecond === 1) {
            settings.reminderTimes.forEach(time => {
                if (time.hour === currentHour && time.minute === currentMinute) {
                    console.log('Reminder triggered for:', formatTime(time.hour, time.minute));
                    showReminder();
                }
            });
        }
    }, 1000); // Check every second for better accuracy
    
    reminderIntervals.push(checkInterval);
    console.log('Reminder scheduler started');
}

const reminderMessages = [
    'Remember to place your hand over your head before getting up 🥹🌻',
    'Look up before you stand! 💛',
    'Reminder: Hand over head, look up, then rise slowly 💛🌻',
    'Take a moment to be mindful of your surroundings 🌻',
    'Watch your head! Place your hand over head before standing 🥹🌻',
    'Slow down, look up, and protect your precious brain cells 🥺'
];

function showReminder() {
    const message = reminderMessages[Math.floor(Math.random() * reminderMessages.length)];
    
    vibrateAlert(300);
    
    if ('Notification' in window && Notification.permission === 'granted') {
        new Notification('Dhapli Dhak Protector 🌻', {
            body: message,
            icon: 'icon-192.png',
            badge: 'icon-192.png',
            vibrate: [200, 100, 200]
        });
    }
    
    // Visual feedback
    const guidanceText = document.getElementById('guidanceText');
    if (guidanceText) {
        guidanceText.textContent = message;
        guidanceText.style.opacity = '1';
        guidanceText.style.color = 'var(--sunflower-orange)';
        
        setTimeout(() => {
            guidanceText.style.opacity = '0.6';
            guidanceText.style.color = 'var(--brown-text)';
        }, 4000);
    }
}

function requestNotificationPermission() {
    if (!('Notification' in window)) {
        console.log('This browser does not support notifications');
        return;
    }
    
    if (Notification.permission === 'default') {
        Notification.requestPermission().then(permission => {
            if (permission === 'granted') {
                console.log('Notification permission granted');
                // Show a test notification
                new Notification('Dhapli Dhak Protector 🌻', {
                    body: 'Notifications enabled! You will get reminders at set times 💛',
                    icon: 'icon-192.png'
                });
            } else {
                alert('Notifications blocked. Please enable them in browser settings for reminders to work.');
            }
        });
    } else if (Notification.permission === 'denied') {
        alert('Notifications are blocked. Please enable them in your browser settings.');
    }
}

// ========================================
// MOTION DETECTION
// ========================================

function enableMotionDetection() {
    if (typeof DeviceMotionEvent === "undefined") {
        alert("Motion sensors not supported on this device ❌");
        return;
    }

    if (typeof DeviceMotionEvent.requestPermission === "function") {
        // iOS 13+ requires permission
        DeviceMotionEvent.requestPermission().then(permission => {
            if (permission === "granted") {
                startMotionListening();
                alert("Motion Shield activated! ✅\n\nThe app will now alert you when it detects sudden movement.");
            } else {
                alert("Motion permission denied ❌\n\nPlease allow motion access in your device settings.");
            }
        }).catch(err => {
            console.error("Motion permission error:", err);
            alert("Error requesting motion permission. Please try again.");
        });
    } else {
        // Android and other devices
        startMotionListening();
        alert("Motion Shield activated! ✅\n\nThe app will now alert you when it detects sudden movement.");
    }
}

function disableMotionDetection() {
    window.removeEventListener('devicemotion', handleMotion);
    motionEnabled = false;
    updateProtectionStatus();
}

function startMotionListening() {
    window.addEventListener('devicemotion', handleMotion);
    motionEnabled = true;
    updateProtectionStatus();
    console.log('Motion detection started');
}

function handleMotion(event) {
    if (!motionEnabled) return;

    const acc = event.accelerationIncludingGravity;
    if (!acc) return;

    const now = Date.now();
    if (now - lastAlertTime < ALERT_COOLDOWN) return;

    // Calculate total acceleration magnitude
    const x = acc.x || 0;
    const y = acc.y || 0;
    const z = acc.z || 0;
    
    const totalAcceleration = Math.sqrt(x * x + y * y + z * z);
    
    // Log motion for debugging (only occasionally to avoid spam)
    if (Math.random() < 0.01) { // Log 1% of motion events
        console.log('Motion detected - Total acceleration:', totalAcceleration.toFixed(2));
    }
    
    // Detect sudden movement in any direction
    if (totalAcceleration > RISK_THRESHOLD) {
        console.log('ALERT! High acceleration detected:', totalAcceleration.toFixed(2));
        lastAlertTime = now;
        triggerProtectionAlert();
    }
}

function triggerProtectionAlert() {
    vibrateAlert(400);

    const message = '🛑 Hand on head before standing! 🌻';

    const guidanceText = document.getElementById('guidanceText');
    if (guidanceText) {
        guidanceText.textContent = '⚠️ Sudden movement detected — stay safe!';
        guidanceText.style.opacity = '1';
        guidanceText.style.color = '#f44336';
        
        setTimeout(() => {
            guidanceText.textContent = 'Hand on head before standing 🌻';
            guidanceText.style.opacity = '0.6';
            guidanceText.style.color = 'var(--brown-text)';
        }, 5000);
    }

    if ('Notification' in window && Notification.permission === 'granted') {
        new Notification('Dhapli Dhak Protector 🌻', {
            body: message,
            vibrate: [200, 100, 200],
            icon: 'icon-192.png'
        });
    }
}

function updateProtectionStatus() {
    const statusEl = document.getElementById('protectionStatus');
    const buttonEl = document.getElementById('toggleProtection');
    
    if (statusEl) {
        statusEl.textContent = motionEnabled ? 'ON 🟢' : 'OFF 🔴';
        statusEl.style.color = motionEnabled ? '#4CAF50' : '#f44336';
    }
    
    if (buttonEl) {
        buttonEl.textContent = motionEnabled ? '🛑 Turn Dhak Shield OFF' : '🛡️ Turn Dhak Shield ON';
        buttonEl.style.background = motionEnabled ? '#f44336' : 'var(--sunflower-orange)';
    }
}

function toggleProtection() {
    if (motionEnabled) {
        disableMotionDetection();
    } else {
        enableMotionDetection();
    }
}

// ========================================
// TEST FUNCTIONS
// ========================================

function testMotionShield() {
    if (!motionEnabled) {
        alert('Please turn ON the Motion Shield first! 🛡️');
        return;
    }
    
    alert('Motion Shield is active! Now move your phone suddenly to test the alert. 📱');
}

function testReminder() {
    showReminder();
}

// ========================================
// DATA MANAGEMENT
// ========================================

function exportData() {
    const data = {
        incidents: getIncidents(),
        settings: getSettings(),
        exportDate: new Date().toISOString()
    };
    
    const dataStr = JSON.stringify(data, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    
    const link = document.createElement('a');
    link.href = url;
    link.download = `dhapli-dhak-backup-${new Date().toISOString().split('T')[0]}.json`;
    link.click();
    
    URL.revokeObjectURL(url);
    
    // Also export as CSV spreadsheet
    exportToSpreadsheet();
}

/**
 * Automatically export data to CSV spreadsheet
 */
function exportToSpreadsheet() {
    const incidents = getIncidents();
    
    if (incidents.length === 0) {
        return; // Silently return if no data
    }
    
    // Create CSV header
    let csv = 'Date,Time,Day,Location,Activity,Severity\n';
    
    // Add each incident as a row
    incidents.forEach(incident => {
        const date = new Date(incident.timestamp);
        const dateStr = date.toLocaleDateString();
        const timeStr = date.toLocaleTimeString();
        const dayStr = date.toLocaleDateString('en-US', { weekday: 'long' });
        
        csv += `"${dateStr}","${timeStr}","${dayStr}","${incident.location}","${incident.activity}","${incident.severity}"\n`;
    });
    
    // Create and download CSV file
    const csvBlob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const csvUrl = URL.createObjectURL(csvBlob);
    
    const link = document.createElement('a');
    link.href = csvUrl;
    link.download = `dhapli-dhak-spreadsheet-${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    
    URL.revokeObjectURL(csvUrl);
}

/**
 * Auto-export to spreadsheet whenever a new incident is logged
 */
function autoExportToSpreadsheet() {
    const incidents = getIncidents();
    
    // Only auto-export if there are incidents
    if (incidents.length > 0) {
        exportToSpreadsheet();
    }
}

function clearAllData() {
    if (confirm('Are you sure you want to delete all data? This cannot be undone!')) {
        localStorage.clear();
        location.reload();
    }
}

// ========================================
// PWA INSTALLATION
// ========================================

let deferredPrompt;

window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    
    const installPrompt = document.getElementById('installPrompt');
    installPrompt.classList.remove('hidden');
    
    installPrompt.onclick = async () => {
        deferredPrompt.prompt();
        const { outcome } = await deferredPrompt.userChoice;
        
        if (outcome === 'accepted') {
            console.log('User accepted install');
        }
        
        deferredPrompt = null;
        installPrompt.classList.add('hidden');
    };
});

// ========================================
// INITIALIZATION
// ========================================

window.addEventListener('load', () => {
    updateStreakDisplay();
    updateRecentIncidents();
    updatePatternStats();
    loadSettings();
    
    requestNotificationPermission();
    scheduleAllReminders();
    
    // Activate home tab by default
    switchTab('home');
    
    // Register service worker
    if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register('sw.js')
            .then(reg => console.log('Service Worker registered', reg))
            .catch(err => console.log('Service Worker registration failed', err));
    }
    
    // Set up toggle protection button
    const toggleBtn = document.getElementById('toggleProtection');
    if (toggleBtn) {
        toggleBtn.onclick = toggleProtection;
    }
});

// Close modal when clicking outside
window.onclick = (event) => {
    const modal = document.getElementById('logModal');
    if (event.target === modal) {
        closeLogModal();
    }
};
