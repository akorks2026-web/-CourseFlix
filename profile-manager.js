// Profile Avatar Manager
class ProfileAvatarManager {
    constructor() {
        this.avatars = [
            {
                id: 1,
                name: 'Default User',
                icon: 'fas fa-user-circle',
                color: '#007BFF'
            },
            {
                id: 2,
                name: 'Astronaut', 
                icon: 'fas fa-user-astronaut',
                color: '#17A2B8'
            },
            {
                id: 3,
                name: 'Ninja',
                icon: 'fas fa-user-ninja',
                color: '#28A745'
            },
            {
                id: 4,
                name: 'Business',
                icon: 'fas fa-user-tie',
                color: '#FFC107'
            },
            {
                id: 5,
                name: 'Graduate',
                icon: 'fas fa-user-graduate',
                color: '#DC3545'
            }
        ];
        
        this.init();
    }
    
    async init() {
        // Load avatars from admin settings if available
        await this.loadAdminAvatars();
        this.createAvatarModal();
        this.setupEventListeners();
        
        // Load user's current avatar
        await this.loadUserAvatar();
        
        // Listen for Firebase auth state changes
        if (typeof firebase !== 'undefined' && firebase.auth) {
            firebase.auth().onAuthStateChanged(async (user) => {
                if (user) {
                    // User logged in, load their avatar
                    await this.loadUserAvatar();
                }
            });
        }
        
        // Listen for avatar update events from other parts of the app
        window.addEventListener('avatarUpdated', (event) => {
            this.updateAvatarDisplay(event.detail);
        });
        
        // Update avatar display periodically to handle page navigation
        setInterval(() => {
            const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
            if (currentUser.selectedAvatar) {
                this.updateAvatarDisplay(currentUser.selectedAvatar);
            }
        }, 2000);
    }

    async loadAdminAvatars() {
        try {
            // Check if Firebase is available
            if (typeof firebase !== 'undefined' && typeof db !== 'undefined') {
                const settingsDoc = await db.collection('settings').doc('avatars').get();
                if (settingsDoc.exists) {
                    const settings = settingsDoc.data();
                    if (settings.selectedAvatars && settings.selectedAvatars.length > 0) {
                        // Update avatars array with admin-defined icons
                        this.avatars = settings.selectedAvatars.map((icon, index) => ({
                            id: index + 1,
                            name: this.getAvatarName(icon),
                            icon: icon,
                            color: this.getAvatarColor(index)
                        }));
                    }
                }
            }
        } catch (error) {
            console.error('Error loading admin avatars:', error);
            // Fall back to default avatars
        }
    }

    getAvatarName(icon) {
        const nameMap = {
            'fas fa-user-circle': 'Default User',
            'fas fa-user-astronaut': 'Astronaut',
            'fas fa-user-ninja': 'Ninja',
            'fas fa-user-tie': 'Business',
            'fas fa-user-graduate': 'Graduate',
            'fas fa-robot': 'Robot',
            'fas fa-cat': 'Cat',
            'fas fa-dragon': 'Dragon',
            'fas fa-user-doctor': 'Doctor',
            'fas fa-user-secret': 'Secret Agent'
        };
        return nameMap[icon] || 'Avatar';
    }

    getAvatarColor(index) {
        const colors = ['#007BFF', '#17A2B8', '#28A745', '#FFC107', '#DC3545'];
        return colors[index % colors.length];
    }
    
    createAvatarModal() {
        // Remove existing modal if it exists
        const existingModal = document.getElementById('avatarModal');
        if (existingModal) {
            existingModal.remove();
        }

        const modalHTML = `
            <div id="avatarModal" class="avatar-modal" style="display: none;">
                <div class="avatar-modal-content">
                    <div class="avatar-modal-header">
                        <h3>Choose Your Profile Avatar</h3>
                        <span class="avatar-close">&times;</span>
                    </div>
                    <div class="avatar-modal-body">
                        <div class="avatar-grid">
                            ${this.avatars.map(avatar => `
                                <div class="avatar-option" data-avatar-id="${avatar.id}">
                                    <i class="${avatar.icon}" style="color: ${avatar.color}"></i>
                                    <span>${avatar.name}</span>
                                </div>
                            `).join('')}
                        </div>
                        <div class="avatar-actions" style="margin-top: 1rem; text-align: center;">
                            <button class="btn btn-primary" onclick="avatarManager.saveSelection()">Save Selection</button>
                            <button class="btn btn-secondary" onclick="avatarManager.hideModal()" style="margin-left: 0.5rem;">Cancel</button>
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        document.body.insertAdjacentHTML('beforeend', modalHTML);
        
        // Add CSS styles
        const styles = `
            <style>
                .avatar-modal {
                    position: fixed;
                    z-index: 10000;
                    left: 0;
                    top: 0;
                    width: 100%;
                    height: 100%;
                    background-color: rgba(0, 0, 0, 0.8);
                    backdrop-filter: blur(10px);
                }
                
                .avatar-modal-content {
                    background: rgba(255, 255, 255, 0.05);
                    margin: 5% auto;
                    padding: 0;
                    border: 1px solid rgba(255, 255, 255, 0.1);
                    border-radius: 20px;
                    width: 90%;
                    max-width: 500px;
                    backdrop-filter: blur(20px);
                    animation: modalSlideIn 0.3s ease;
                }
                
                @keyframes modalSlideIn {
                    from { opacity: 0; transform: translateY(-50px); }
                    to { opacity: 1; transform: translateY(0); }
                }
                
                .avatar-modal-header {
                    padding: 1.5rem;
                    border-bottom: 1px solid rgba(255, 255, 255, 0.1);
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                }
                
                .avatar-modal-header h3 {
                    color: #ffffff;
                    margin: 0;
                    font-size: 1.3rem;
                }
                
                .avatar-close {
                    color: #aaa;
                    font-size: 2rem;
                    font-weight: bold;
                    cursor: pointer;
                    transition: color 0.3s ease;
                }
                
                .avatar-close:hover {
                    color: #007BFF;
                }
                
                .avatar-modal-body {
                    padding: 1.5rem;
                }
                
                .avatar-grid {
                    display: grid;
                    grid-template-columns: repeat(auto-fit, minmax(100px, 1fr));
                    gap: 1rem;
                }
                
                .avatar-option {
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    gap: 8px;
                    padding: 1rem;
                    background: rgba(255, 255, 255, 0.05);
                    border: 2px solid rgba(255, 255, 255, 0.1);
                    border-radius: 15px;
                    cursor: pointer;
                    transition: all 0.3s ease;
                }
                
                .avatar-option:hover {
                    background: rgba(0, 123, 255, 0.1);
                    border-color: rgba(0, 123, 255, 0.3);
                    transform: translateY(-3px);
                }
                
                .avatar-option.selected {
                    background: rgba(0, 123, 255, 0.2);
                    border-color: #007BFF;
                }
                
                .avatar-option i {
                    font-size: 2.5rem;
                    transition: transform 0.3s ease;
                }
                
                .avatar-option:hover i {
                    transform: scale(1.1);
                }
                
                .avatar-option span {
                    color: #ffffff;
                    font-size: 0.9rem;
                    font-weight: 500;
                }
            </style>
        `;
        
        if (!document.getElementById('avatarModalStyles')) {
            document.head.insertAdjacentHTML('beforeend', styles.replace('<style>', '<style id="avatarModalStyles">'));
        }
    }
    
    setupEventListeners() {
        const modal = document.getElementById('avatarModal');
        const closeBtn = document.querySelector('.avatar-close');
        
        // Close modal
        if (closeBtn) {
            closeBtn.addEventListener('click', () => this.hideModal());
        }
        
        if (modal) {
            modal.addEventListener('click', (e) => {
                if (e.target === modal) this.hideModal();
            });
        }
        
        // Avatar selection
        document.querySelectorAll('.avatar-option').forEach(option => {
            option.addEventListener('click', (e) => {
                // Remove previous selection
                document.querySelectorAll('.avatar-option.selected').forEach(opt => {
                    opt.classList.remove('selected');
                });
                
                // Add selection to clicked option
                e.currentTarget.classList.add('selected');
                
                // Store selected avatar ID
                this.selectedAvatarId = parseInt(e.currentTarget.dataset.avatarId);
            });
        });
    }
    
    async saveSelection() {
        if (!this.selectedAvatarId) {
            this.showMessage('Please select an avatar first!', 'warning');
            return;
        }
        
        const avatar = this.avatars.find(a => a.id === this.selectedAvatarId);
        if (!avatar) return;
        
        try {
            // Update local storage immediately
            const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
            currentUser.selectedAvatar = avatar;
            localStorage.setItem('currentUser', JSON.stringify(currentUser));
            
            // Also save to userProfile for additional persistence
            const userProfile = JSON.parse(localStorage.getItem('userProfile') || '{}');
            userProfile.selectedAvatar = avatar;
            localStorage.setItem('userProfile', JSON.stringify(userProfile));
            
            // Update Firestore if user is logged in and Firebase is available
            if (typeof firebase !== 'undefined' && typeof db !== 'undefined') {
                const currentFirebaseUser = firebase.auth?.currentUser;
                if (currentFirebaseUser) {
                    await db.collection('users').doc(currentFirebaseUser.uid).update({
                        selectedAvatar: avatar,
                        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
                    });
                    console.log('Avatar saved to Firestore successfully');
                }
            }
            
            // Update UI immediately
            this.updateAvatarDisplay(avatar);
            
            // Close modal
            this.hideModal();
            
            // Show success message
            this.showMessage('Profile avatar updated successfully!', 'success');
            
            // Trigger a global avatar update event
            window.dispatchEvent(new CustomEvent('avatarUpdated', { detail: avatar }));
            
        } catch (error) {
            console.error('Error saving avatar:', error);
            this.showMessage('Error saving avatar. Please try again.', 'error');
        }
    }
    
    async loadUserAvatar() {
        try {
            // First check localStorage
            const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
            const userProfile = JSON.parse(localStorage.getItem('userProfile') || '{}');
            let selectedAvatar = currentUser.selectedAvatar || userProfile.selectedAvatar;
            
            // If no local avatar, try to load from Firestore
            if (!selectedAvatar && typeof firebase !== 'undefined' && typeof db !== 'undefined') {
                const currentFirebaseUser = firebase.auth?.currentUser;
                if (currentFirebaseUser) {
                    const userDoc = await db.collection('users').doc(currentFirebaseUser.uid).get();
                    if (userDoc.exists) {
                        const userData = userDoc.data();
                        if (userData.selectedAvatar) {
                            selectedAvatar = userData.selectedAvatar;
                            // Save to localStorage for faster access
                            currentUser.selectedAvatar = selectedAvatar;
                            localStorage.setItem('currentUser', JSON.stringify(currentUser));
                        }
                    }
                }
            }
            
            // Apply the avatar if found
            if (selectedAvatar) {
                this.updateAvatarDisplay(selectedAvatar);
            }
            
        } catch (error) {
            console.error('Error loading user avatar:', error);
        }
    }
    
    showModal() {
        const modal = document.getElementById('avatarModal');
        modal.style.display = 'block';
        document.body.style.overflow = 'hidden';
    }
    
    hideModal() {
        const modal = document.getElementById('avatarModal');
        modal.style.display = 'none';
        document.body.style.overflow = 'auto';
    }
    
    selectAvatar(avatarId) {
        const avatar = this.avatars.find(a => a.id === avatarId);
        if (!avatar) return;
        
        // Update user avatar in localStorage
        const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
        currentUser.selectedAvatar = avatar;
        localStorage.setItem('currentUser', JSON.stringify(currentUser));
        
        // Update UI
        this.updateAvatarDisplay(avatar);
        
        // Close modal
        this.hideModal();
        
        // Show success message
        this.showMessage('Profile avatar updated successfully!');
    }
    
    updateAvatarDisplay(avatar) {
        // Find all potential avatar elements
        const avatarSelectors = ['#userAvatar', '.user-avatar', '.user-avatar-icon'];
        
        avatarSelectors.forEach(selector => {
            const elements = document.querySelectorAll(selector);
            elements.forEach(el => {
                if (el.tagName === 'IMG') {
                    // Replace img with icon
                    const iconElement = document.createElement('i');
                    iconElement.id = el.id;
                    iconElement.className = `user-avatar-icon ${avatar.icon}`;
                    iconElement.style.color = avatar.color;
                    iconElement.style.fontSize = '2rem';
                    iconElement.style.cursor = 'pointer';
                    iconElement.onclick = () => this.showModal();
                    
                    // Copy any additional styles
                    if (el.style.width) iconElement.style.fontSize = '2rem';
                    
                    el.parentNode.replaceChild(iconElement, el);
                } else {
                    // Update existing icon
                    el.className = `user-avatar-icon ${avatar.icon}`;
                    el.style.color = avatar.color;
                    el.style.fontSize = '2rem';
                    el.style.cursor = 'pointer';
                    
                    // Ensure click handler is present
                    if (!el.onclick) {
                        el.onclick = () => this.showModal();
                    }
                }
            });
        });
        
        // Force update user manager if available
        if (typeof userManager !== 'undefined' && userManager.updateUserAvatar) {
            setTimeout(() => userManager.updateUserAvatar(), 100);
        }
    }
    
    getCurrentAvatar() {
        const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
        return currentUser.selectedAvatar || this.avatars[0];
    }
    
    showMessage(message, type = 'success') {
        // Create temporary message
        const messageEl = document.createElement('div');
        messageEl.className = `avatar-message avatar-${type}`;
        messageEl.textContent = message;
        
        let backgroundColor;
        switch(type) {
            case 'success':
                backgroundColor = 'linear-gradient(135deg, #28a745, #20c997)';
                break;
            case 'warning':
                backgroundColor = 'linear-gradient(135deg, #ffc107, #fd7e14)';
                break;
            case 'error':
                backgroundColor = 'linear-gradient(135deg, #dc3545, #e83e8c)';
                break;
            default:
                backgroundColor = 'linear-gradient(135deg, #007bff, #17a2b8)';
        }
        
        messageEl.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: ${backgroundColor};
            color: white;
            padding: 1rem 1.5rem;
            border-radius: 10px;
            z-index: 10001;
            animation: slideInRight 0.3s ease;
            font-weight: 500;
            box-shadow: 0 4px 20px rgba(0,0,0,0.15);
        `;
        
        document.body.appendChild(messageEl);
        
        // Remove after 3 seconds
        setTimeout(() => {
            messageEl.style.animation = 'slideOutRight 0.3s ease';
            setTimeout(() => messageEl.remove(), 300);
        }, 3000);
    }
}

// Initialize avatar manager
const avatarManager = new ProfileAvatarManager();

// Export for global use
window.avatarManager = avatarManager;