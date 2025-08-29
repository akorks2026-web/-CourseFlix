// Enhanced User Manager - Rename to user-manager.js
class UserManager {
    constructor() {
        this.currentUser = null;
        this.sessionTimeout = 30 * 60 * 1000; // 30 minutes in milliseconds
        this.timeoutWarning = 5 * 60 * 1000; // 5 minutes warning
        this.sessionTimer = null;
        this.warningTimer = null;
        this.lastActivity = Date.now();
        this.isFirstVisit = !localStorage.getItem('hasVisited');
        this.init();
    }
    
    init() {
        // Wait for Firebase to be ready
        document.addEventListener('DOMContentLoaded', () => {
            if (typeof firebase !== 'undefined') {
                this.auth = firebase.auth();
                this.db = firebase.firestore();
                this.setupAuthListener();
                this.setupActivityTracking();
                this.handleFirstTimeVisitor();
            }
        });
    }
    
    setupAuthListener() {
        this.auth.onAuthStateChanged((user) => {
            this.currentUser = user;
            this.updateUI();
            
            if (user) {
                // User is logged in - start session management
                this.startSessionTimer();
                this.markAsVisited();
            } else {
                // User is not logged in - clear session timers
                this.clearSessionTimers();
            }
        });
    }
    
    updateUI() {
        const userMenu = document.getElementById('userMenu');
        const guestMenu = document.getElementById('guestMenu');
        const userName = document.getElementById('userName');
        const userAvatar = document.getElementById('userAvatar');
        
        if (this.currentUser && userMenu && guestMenu) {
            // User is logged in
            const displayName = this.currentUser.displayName || 
                               this.extractNameFromEmail(this.currentUser.email) || 
                               'User';
            
            if (userName) {
                userName.textContent = displayName;
            }
            
            // Update avatar
            this.updateUserAvatar();
            
            // Show user menu, hide guest menu
            userMenu.style.display = 'flex';
            guestMenu.style.display = 'none';
            
        } else if (userMenu && guestMenu) {
            // User is not logged in
            userMenu.style.display = 'none';
            guestMenu.style.display = 'flex';
        }
    }

    extractNameFromEmail(email) {
        if (!email) return 'User';
        // Extract name from email (before @)
        const namepart = email.split('@')[0];
        // Capitalize first letter and replace dots/underscores with spaces
        return namepart.replace(/[._]/g, ' ')
                      .replace(/\b\w/g, l => l.toUpperCase());
    }
    
    updateUserAvatar() {
        const userAvatar = document.getElementById('userAvatar');
        if (!userAvatar) return;
        
        // Get saved avatar from localStorage or user data
        const savedUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
        const userProfile = JSON.parse(localStorage.getItem('userProfile') || '{}');
        const selectedAvatar = savedUser.selectedAvatar || userProfile.selectedAvatar;
        
        if (selectedAvatar) {
            // Use custom avatar icon
            if (userAvatar.tagName === 'IMG') {
                const iconElement = document.createElement('i');
                iconElement.id = 'userAvatar';
                iconElement.className = `user-avatar-icon ${selectedAvatar.icon}`;
                iconElement.style.color = selectedAvatar.color;
                iconElement.style.fontSize = '2rem';
                iconElement.style.cursor = 'pointer';
                iconElement.onclick = () => window.avatarManager?.showModal();
                userAvatar.parentNode.replaceChild(iconElement, userAvatar);
            } else {
                userAvatar.className = `user-avatar-icon ${selectedAvatar.icon}`;
                userAvatar.style.color = selectedAvatar.color;
                userAvatar.style.fontSize = '2rem';
            }
        } else if (this.currentUser && this.currentUser.photoURL) {
            // Use Google photo
            if (userAvatar.tagName === 'I') {
                const imgElement = document.createElement('img');
                imgElement.id = 'userAvatar';
                imgElement.className = 'user-avatar';
                imgElement.src = this.currentUser.photoURL;
                imgElement.alt = 'User Avatar';
                imgElement.style.width = '32px';
                imgElement.style.height = '32px';
                imgElement.style.borderRadius = '50%';
                imgElement.style.objectFit = 'cover';
                imgElement.style.border = '2px solid #007BFF';
                imgElement.style.cursor = 'pointer';
                imgElement.onclick = () => window.avatarManager?.showModal();
                userAvatar.parentNode.replaceChild(imgElement, userAvatar);
            } else {
                userAvatar.src = this.currentUser.photoURL;
                userAvatar.style.width = '32px';
                userAvatar.style.height = '32px';
            }
        } else {
            // Use default icon
            if (userAvatar.tagName === 'IMG') {
                const iconElement = document.createElement('i');
                iconElement.id = 'userAvatar';
                iconElement.className = 'user-avatar-icon fas fa-user-circle';
                iconElement.style.color = '#007BFF';
                iconElement.style.fontSize = '2rem';
                iconElement.style.cursor = 'pointer';
                iconElement.onclick = () => window.avatarManager?.showModal();
                userAvatar.parentNode.replaceChild(iconElement, userAvatar);
            } else {
                userAvatar.className = 'user-avatar-icon fas fa-user-circle';
                userAvatar.style.color = '#007BFF';
                userAvatar.style.fontSize = '2rem';
            }
        }
        
        // Ensure click event is always present
        const currentAvatar = document.getElementById('userAvatar');
        if (currentAvatar) {
            currentAvatar.onclick = () => window.avatarManager?.showModal();
            currentAvatar.style.cursor = 'pointer';
        }
    }
    
    async signOut() {
        try {
            // Clear local storage first
            localStorage.removeItem('currentUser');
            localStorage.removeItem('userProfile');
            localStorage.removeItem('selectedAvatar');
            
            // Sign out from Firebase
            await this.auth.signOut();
            
            console.log('Successfully signed out');
            
            // Force UI update
            this.currentUser = null;
            this.updateUI();
            
            // Show success notification if available
            if (typeof showNotification === 'function') {
                showNotification('Logged out successfully!', 'success');
            }
            
            // Redirect to home page after a short delay
            setTimeout(() => {
                if (window.location.pathname !== '/index.html' && 
                    !window.location.pathname.endsWith('index.html') &&
                    window.location.pathname !== '/') {
                    window.location.href = 'index.html';
                }
            }, 1000);
            
            return true;
        } catch (error) {
            console.error('Sign out error:', error);
            
            // Show error notification if available
            if (typeof showNotification === 'function') {
                showNotification('Error during logout. Please try again.', 'error');
            }
            
            return false;
        }
    }
    
    getCurrentUser() {
        return this.currentUser;
    }
    
    isAuthenticated() {
        return !!this.currentUser;
    }
    
    // Check authentication state (for backward compatibility)
    checkAuthState() {
        return new Promise((resolve) => {
            if (this.auth) {
                const unsubscribe = this.auth.onAuthStateChanged((user) => {
                    unsubscribe();
                    resolve(user);
                });
            } else {
                resolve(null);
            }
        });
    }
    
    // Session Management Methods
    startSessionTimer() {
        this.clearSessionTimers();
        this.lastActivity = Date.now();
        
        // Warning timer (5 minutes before logout)
        this.warningTimer = setTimeout(() => {
            this.showSessionWarning();
        }, this.sessionTimeout - this.timeoutWarning);
        
        // Logout timer (30 minutes)
        this.sessionTimer = setTimeout(() => {
            this.handleSessionTimeout();
        }, this.sessionTimeout);
    }
    
    clearSessionTimers() {
        if (this.sessionTimer) {
            clearTimeout(this.sessionTimer);
            this.sessionTimer = null;
        }
        if (this.warningTimer) {
            clearTimeout(this.warningTimer);
            this.warningTimer = null;
        }
    }
    
    resetSessionTimer() {
        if (this.currentUser) {
            this.startSessionTimer();
        }
    }
    
    setupActivityTracking() {
        const events = ['mousedown', 'mousemove', 'keypress', 'scroll', 'touchstart', 'click'];
        
        events.forEach(event => {
            document.addEventListener(event, () => {
                this.lastActivity = Date.now();
                if (this.currentUser) {
                    this.resetSessionTimer();
                }
            }, true);
        });
    }
    
    showSessionWarning() {
        if (!this.currentUser) return;
        
        const modal = this.createSessionWarningModal();
        document.body.appendChild(modal);
        modal.style.display = 'block';
    }
    
    createSessionWarningModal() {
        const modal = document.createElement('div');
        modal.id = 'sessionWarningModal';
        modal.className = 'modal';
        modal.style.cssText = `
            display: none;
            position: fixed;
            z-index: 2000;
            left: 0;
            top: 0;
            width: 100%;
            height: 100%;
            background-color: rgba(0, 0, 0, 0.8);
            backdrop-filter: blur(10px);
        `;
        
        modal.innerHTML = `
            <div class="modal-content" style="
                background: linear-gradient(135deg, #1a1a2e, #16213e);
                margin: 15% auto;
                padding: 2rem;
                border: 1px solid rgba(255, 255, 255, 0.2);
                border-radius: 20px;
                width: 90%;
                max-width: 400px;
                text-align: center;
                color: white;
            ">
                <div style="margin-bottom: 1.5rem;">
                    <i class="fas fa-clock" style="font-size: 3rem; color: #ff6b6b; margin-bottom: 1rem;"></i>
                    <h3 style="margin-bottom: 1rem; color: #ffffff;">Session Expiring Soon</h3>
                    <p style="color: #b0b0b0; line-height: 1.6;">Your session will expire in 5 minutes due to inactivity. Would you like to stay logged in?</p>
                </div>
                <div style="display: flex; gap: 1rem; justify-content: center;">
                    <button id="stayLoggedIn" class="btn" style="
                        background: #007BFF;
                        color: white;
                        border: none;
                        padding: 12px 24px;
                        border-radius: 50px;
                        cursor: pointer;
                        font-weight: 600;
                    ">Stay Logged In</button>
                    <button id="logoutNow" class="btn" style="
                        background: transparent;
                        color: #ff6b6b;
                        border: 2px solid #ff6b6b;
                        padding: 10px 22px;
                        border-radius: 50px;
                        cursor: pointer;
                        font-weight: 600;
                    ">Logout Now</button>
                </div>
            </div>
        `;
        
        // Add event listeners
        modal.querySelector('#stayLoggedIn').addEventListener('click', () => {
            this.resetSessionTimer();
            modal.remove();
        });
        
        modal.querySelector('#logoutNow').addEventListener('click', () => {
            modal.remove();
            this.signOut();
        });
        
        return modal;
    }
    
    async handleSessionTimeout() {
        if (!this.currentUser) return;
        
        // Show timeout message
        if (typeof showNotification === 'function') {
            showNotification('Session expired due to inactivity. Please login again.', 'warning');
        }
        
        // Sign out user
        await this.signOut();
    }
    
    // First Time Visitor Methods
    handleFirstTimeVisitor() {
        if (this.isFirstVisit && !this.currentUser) {
            setTimeout(() => {
                this.showFirstTimeModal();
            }, 2000); // Show after 2 seconds
        }
    }
    
    showFirstTimeModal() {
        const modal = this.createFirstTimeModal();
        document.body.appendChild(modal);
        modal.style.display = 'block';
    }
    
    createFirstTimeModal() {
        const modal = document.createElement('div');
        modal.id = 'firstTimeModal';
        modal.className = 'modal';
        modal.style.cssText = `
            display: none;
            position: fixed;
            z-index: 2000;
            left: 0;
            top: 0;
            width: 100%;
            height: 100%;
            background-color: rgba(0, 0, 0, 0.8);
            backdrop-filter: blur(10px);
        `;
        
        modal.innerHTML = `
            <div class="modal-content" style="
                background: linear-gradient(135deg, #1a1a2e, #16213e);
                margin: 10% auto;
                padding: 2rem;
                border: 1px solid rgba(255, 255, 255, 0.2);
                border-radius: 20px;
                width: 90%;
                max-width: 500px;
                text-align: center;
                color: white;
            ">
                <div style="margin-bottom: 2rem;">
                    <i class="fas fa-graduation-cap" style="font-size: 3rem; color: #007BFF; margin-bottom: 1rem;"></i>
                    <h2 style="margin-bottom: 1rem; color: #ffffff;">Welcome to CourseFlix AI!</h2>
                    <p style="color: #b0b0b0; line-height: 1.6; margin-bottom: 1.5rem;">Access premium courses in AI, Marketing, and Content Creation completely free. Sign in to unlock full features and track your progress.</p>
                    <div style="background: rgba(0, 123, 255, 0.1); padding: 1rem; border-radius: 10px; margin-bottom: 1.5rem;">
                        <h4 style="color: #007BFF; margin-bottom: 0.5rem;">Benefits of signing in:</h4>
                        <ul style="text-align: left; color: #bbb; list-style: none; padding-left: 0;">
                            <li style="margin-bottom: 0.5rem;"><i class="fas fa-check" style="color: #00d4aa; margin-right: 0.5rem;"></i> Download course materials</li>
                            <li style="margin-bottom: 0.5rem;"><i class="fas fa-check" style="color: #00d4aa; margin-right: 0.5rem;"></i> Track your learning progress</li>
                            <li style="margin-bottom: 0.5rem;"><i class="fas fa-check" style="color: #00d4aa; margin-right: 0.5rem;"></i> Save your favorite courses</li>
                            <li><i class="fas fa-check" style="color: #00d4aa; margin-right: 0.5rem;"></i> Get personalized recommendations</li>
                        </ul>
                    </div>
                </div>
                <div style="display: flex; gap: 1rem; justify-content: center; flex-wrap: wrap;">
                    <a href="login.html" class="btn" style="
                        background: #007BFF;
                        color: white;
                        border: none;
                        padding: 12px 24px;
                        border-radius: 50px;
                        cursor: pointer;
                        font-weight: 600;
                        text-decoration: none;
                        display: inline-flex;
                        align-items: center;
                        gap: 8px;
                    "><i class="fas fa-sign-in-alt"></i> Sign In</a>
                    <button id="continueAsGuest" class="btn" style="
                        background: transparent;
                        color: #bbb;
                        border: 2px solid rgba(255, 255, 255, 0.3);
                        padding: 10px 22px;
                        border-radius: 50px;
                        cursor: pointer;
                        font-weight: 600;
                    ">Continue as Guest</button>
                </div>
                <p style="font-size: 0.8rem; color: #777; margin-top: 1rem;">You can always sign in later to unlock all features</p>
            </div>
        `;
        
        // Add event listener for guest button
        modal.querySelector('#continueAsGuest').addEventListener('click', () => {
            this.markAsVisited();
            modal.remove();
        });
        
        return modal;
    }
    
    markAsVisited() {
        localStorage.setItem('hasVisited', 'true');
        this.isFirstVisit = false;
    }
    
    // Course Download Protection
    requireAuthForDownload(courseId, downloadCallback) {
        if (!this.isAuthenticated()) {
            this.showLoginRequiredModal(courseId, downloadCallback);
            return false;
        }
        return true;
    }
    
    showLoginRequiredModal(courseId, downloadCallback) {
        const modal = this.createLoginRequiredModal(courseId, downloadCallback);
        document.body.appendChild(modal);
        modal.style.display = 'block';
    }
    
    createLoginRequiredModal(courseId, downloadCallback) {
        const modal = document.createElement('div');
        modal.id = 'loginRequiredModal';
        modal.className = 'modal';
        modal.style.cssText = `
            display: none;
            position: fixed;
            z-index: 2000;
            left: 0;
            top: 0;
            width: 100%;
            height: 100%;
            background-color: rgba(0, 0, 0, 0.8);
            backdrop-filter: blur(10px);
        `;
        
        modal.innerHTML = `
            <div class="modal-content" style="
                background: linear-gradient(135deg, #1a1a2e, #16213e);
                margin: 15% auto;
                padding: 2rem;
                border: 1px solid rgba(255, 255, 255, 0.2);
                border-radius: 20px;
                width: 90%;
                max-width: 450px;
                text-align: center;
                color: white;
            ">
                <div style="margin-bottom: 2rem;">
                    <i class="fas fa-lock" style="font-size: 3rem; color: #ff6b6b; margin-bottom: 1rem;"></i>
                    <h3 style="margin-bottom: 1rem; color: #ffffff;">Authentication Required</h3>
                    <p style="color: #b0b0b0; line-height: 1.6;">Please sign in to download course materials and access premium features.</p>
                </div>
                <div style="display: flex; gap: 1rem; justify-content: center; flex-wrap: wrap;">
                    <a href="login.html" class="btn" style="
                        background: #007BFF;
                        color: white;
                        border: none;
                        padding: 12px 24px;
                        border-radius: 50px;
                        cursor: pointer;
                        font-weight: 600;
                        text-decoration: none;
                        display: inline-flex;
                        align-items: center;
                        gap: 8px;
                    "><i class="fas fa-sign-in-alt"></i> Sign In</a>
                    <button id="closeLoginModal" class="btn" style="
                        background: transparent;
                        color: #bbb;
                        border: 2px solid rgba(255, 255, 255, 0.3);
                        padding: 10px 22px;
                        border-radius: 50px;
                        cursor: pointer;
                        font-weight: 600;
                    ">Maybe Later</button>
                </div>
            </div>
        `;
        
        // Add event listener for close button
        modal.querySelector('#closeLoginModal').addEventListener('click', () => {
            modal.remove();
        });
        
        return modal;
    }
}

// Initialize user manager
const userManager = new UserManager();

// Global function for sign out (called by buttons)
window.signOut = async function() {
    const success = await userManager.signOut();
    if (success) {
        // Show success message if available
        if (typeof showSuccessMessage === 'function') {
            showSuccessMessage('Logged out successfully!');
        }
    } else {
        if (typeof showErrorMessage === 'function') {
            showErrorMessage('Error during logout. Please try again.');
        }
    }
};

// Export for use in other files
window.userManager = userManager;
window.checkAuthState = userManager.checkAuthState.bind(userManager);
window.getCurrentUser = userManager.getCurrentUser.bind(userManager);
window.isAuthenticated = userManager.isAuthenticated.bind(userManager);
window.requireAuthForDownload = userManager.requireAuthForDownload.bind(userManager);