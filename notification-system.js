// Notification System for User Feedback
class NotificationManager {
    constructor() {
        this.container = null;
        this.init();
    }
    
    init() {
        // Create notification container
        this.container = document.createElement('div');
        this.container.id = 'notificationContainer';
        this.container.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            z-index: 10000;
            display: flex;
            flex-direction: column;
            gap: 10px;
            max-width: 400px;
            pointer-events: none;
        `;
        document.body.appendChild(this.container);
    }
    
    show(message, type = 'info', duration = 5000) {
        const notification = this.createNotification(message, type);
        this.container.appendChild(notification);
        
        // Animate in
        setTimeout(() => {
            notification.style.opacity = '1';
            notification.style.transform = 'translateX(0)';
        }, 10);
        
        // Auto remove
        setTimeout(() => {
            this.remove(notification);
        }, duration);
        
        return notification;
    }
    
    createNotification(message, type) {
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        
        const colors = {
            success: { bg: '#2ed573', icon: 'fas fa-check-circle' },
            error: { bg: '#ff6b6b', icon: 'fas fa-exclamation-circle' },
            warning: { bg: '#ffa500', icon: 'fas fa-exclamation-triangle' },
            info: { bg: '#007BFF', icon: 'fas fa-info-circle' }
        };
        
        const config = colors[type] || colors.info;
        
        notification.style.cssText = `
            background: ${config.bg};
            color: white;
            padding: 16px 20px;
            border-radius: 12px;
            box-shadow: 0 4px 20px rgba(0,0,0,0.3);
            display: flex;
            align-items: center;
            gap: 12px;
            font-weight: 500;
            opacity: 0;
            transform: translateX(100%);
            transition: all 0.3s ease;
            pointer-events: auto;
            cursor: pointer;
            max-width: 100%;
            word-wrap: break-word;
        `;
        
        notification.innerHTML = `
            <i class="${config.icon}" style="font-size: 1.2rem; flex-shrink: 0;"></i>
            <span style="flex: 1;">${message}</span>
            <i class="fas fa-times" style="opacity: 0.7; cursor: pointer; padding: 4px;" onclick="event.stopPropagation(); this.closest('.notification').style.display = 'none';"></i>
        `;
        
        // Click to dismiss
        notification.addEventListener('click', () => {
            this.remove(notification);
        });
        
        return notification;
    }
    
    remove(notification) {
        if (notification && notification.parentNode) {
            notification.style.opacity = '0';
            notification.style.transform = 'translateX(100%)';
            setTimeout(() => {
                if (notification.parentNode) {
                    notification.parentNode.removeChild(notification);
                }
            }, 300);
        }
    }
    
    success(message, duration = 5000) {
        return this.show(message, 'success', duration);
    }
    
    error(message, duration = 7000) {
        return this.show(message, 'error', duration);
    }
    
    warning(message, duration = 6000) {
        return this.show(message, 'warning', duration);
    }
    
    info(message, duration = 5000) {
        return this.show(message, 'info', duration);
    }
}

// Initialize notification manager
const notificationManager = new NotificationManager();

// Global functions for easy access
window.showNotification = (message, type, duration) => notificationManager.show(message, type, duration);
window.showSuccessMessage = (message, duration) => notificationManager.success(message, duration);
window.showErrorMessage = (message, duration) => notificationManager.error(message, duration);
window.showWarningMessage = (message, duration) => notificationManager.warning(message, duration);
window.showInfoMessage = (message, duration) => notificationManager.info(message, duration);

// Export for other modules
window.notificationManager = notificationManager;