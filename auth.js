// Firebase Auth initialization
let auth;
let db;

// Wait for Firebase to load
document.addEventListener('DOMContentLoaded', function() {
    // Check if Firebase is available
    if (typeof firebase !== 'undefined') {
        auth = firebase.auth();
        db = firebase.firestore();
        
        // Check authentication state
        auth.onAuthStateChanged(function(user) {
            if (user) {
                // User is logged in, redirect to homepage
                console.log('User logged in:', user.email);
                // Save user data
                saveUserData(user);
                
                // Show success and redirect if on login page
                if (window.location.pathname.includes('login.html')) {
                    showSuccessMessage('Login successful! Redirecting...');
                    setTimeout(() => {
                        window.location.href = 'index.html';
                    }, 1500);
                }
            }
        });
        
        console.log('🔥 Firebase Auth loaded successfully');
    } else {
        console.error('❌ Firebase failed to load');
        showErrorMessage('System error, please reload the page');
    }
    
    // Bind events
    setupEventListeners();
});

// Setup event listeners
function setupEventListeners() {
    // Login form
    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
        loginForm.addEventListener('submit', handleLogin);
    }
    
    // Register form
    const registerForm = document.getElementById('registerForm');
    if (registerForm) {
        registerForm.addEventListener('submit', handleRegister);
    }
    
    // Add responsive feedback to buttons
    addButtonFeedback();
}

// Add visual feedback to buttons
function addButtonFeedback() {
    const buttons = document.querySelectorAll('.btn');
    buttons.forEach(button => {
        button.addEventListener('mousedown', function() {
            this.style.transform = 'scale(0.98)';
        });
        
        button.addEventListener('mouseup', function() {
            this.style.transform = '';
        });
        
        button.addEventListener('mouseleave', function() {
            this.style.transform = '';
        });
    });
}

// Enhanced login handler with better feedback
async function handleLogin(e) {
    e.preventDefault();
    
    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;
    const submitBtn = e.target.querySelector('button[type="submit"]');
    
    if (!email || !password) {
        showErrorMessage('Please fill in all fields');
        return;
    }
    
    // Show immediate feedback
    setButtonLoading(submitBtn, 'Signing in...');
    showLoading(true);
    hideMessages();
    
    try {
        const userCredential = await auth.signInWithEmailAndPassword(email, password);
        console.log('User logged in:', userCredential.user.email);
        
        // Show success with checkmark
        setButtonSuccess(submitBtn, 'Success!');
        showSuccessMessage('Welcome back! Redirecting...');
        
        // Clear form
        e.target.reset();
        
    } catch (error) {
        console.error('Login error:', error);
        setButtonError(submitBtn, 'Sign In');
        handleAuthError(error);
    } finally {
        showLoading(false);
        // Reset button after delay
        setTimeout(() => {
            resetButton(submitBtn, 'Sign In');
        }, 3000);
    }
}

// Enhanced register handler with better feedback
async function handleRegister(e) {
    e.preventDefault();
    
    const name = document.getElementById('registerName').value;
    const email = document.getElementById('registerEmail').value;
    const password = document.getElementById('registerPassword').value;
    const submitBtn = e.target.querySelector('button[type="submit"]');
    
    if (!name || !email || !password) {
        showErrorMessage('Please fill in all fields');
        return;
    }
    
    if (password.length < 6) {
        showErrorMessage('Password must be at least 6 characters long');
        return;
    }
    
    // Show immediate feedback
    setButtonLoading(submitBtn, 'Creating account...');
    showLoading(true);
    hideMessages();
    
    try {
        const userCredential = await auth.createUserWithEmailAndPassword(email, password);
        
        // Update profile
        await userCredential.user.updateProfile({
            displayName: name
        });
        
        // Send verification email
        await userCredential.user.sendEmailVerification();
        
        console.log('Account created:', userCredential.user.email);
        
        // Show success
        setButtonSuccess(submitBtn, 'Account created!');
        showSuccessMessage('Account created successfully! Please check your email for verification.');
        
        // Save user data to Firestore
        await saveUserToFirestore(userCredential.user, name);
        
        // Clear form
        e.target.reset();
        
        // Switch to login tab after delay
        setTimeout(() => {
            switchTab('login');
        }, 2000);
        
    } catch (error) {
        console.error('Registration error:', error);
        setButtonError(submitBtn, 'Create Account');
        handleAuthError(error);
    } finally {
        showLoading(false);
        // Reset button after delay
        setTimeout(() => {
            resetButton(submitBtn, 'Create New Account');
        }, 3000);
    }
}

// Enhanced Google sign-in with better feedback
async function signInWithGoogle() {
    const googleBtns = document.querySelectorAll('.btn-google');
    const activeBtn = document.querySelector('.auth-form.active .btn-google');
    
    // Show immediate feedback on clicked button
    setButtonLoading(activeBtn, 'Connecting to Google...');
    showLoading(true);
    hideMessages();
    
    try {
        const provider = new firebase.auth.GoogleAuthProvider();
        provider.addScope('email');
        provider.addScope('profile');
        
        const result = await auth.signInWithPopup(provider);
        console.log('Google sign-in successful:', result.user.email);
        
        // Save user data
        await saveUserToFirestore(result.user, result.user.displayName);
        
        // Show success
        setButtonSuccess(activeBtn, 'Google Sign-in Success!');
        showSuccessMessage('Welcome! Redirecting...');
        
    } catch (error) {
        console.error('Google sign-in error:', error);
        
        if (error.code === 'auth/popup-closed-by-user') {
            showErrorMessage('Sign-in cancelled');
            resetButton(activeBtn, activeBtn.textContent.includes('up') ? 'Sign up with Google' : 'Sign in with Google');
        } else if (error.code === 'auth/popup-blocked') {
            showErrorMessage('Pop-up blocked. Please allow pop-ups and try again.');
            setButtonError(activeBtn, 'Pop-up blocked');
        } else {
            handleAuthError(error);
            setButtonError(activeBtn, 'Google Sign-in');
        }
    } finally {
        showLoading(false);
        // Reset all Google buttons after delay
        setTimeout(() => {
            googleBtns.forEach(btn => {
                const text = btn.textContent.includes('up') ? 'Sign up with Google' : 'Sign in with Google';
                resetButton(btn, text);
            });
        }, 3000);
    }
}

// Button state management functions
function setButtonLoading(button, text) {
    if (!button) return;
    button.disabled = true;
    button.style.opacity = '0.8';
    button.innerHTML = `<i class="fas fa-spinner fa-spin"></i> ${text}`;
    button.style.cursor = 'not-allowed';
}

function setButtonSuccess(button, text) {
    if (!button) return;
    button.disabled = true;
    button.style.background = 'linear-gradient(135deg, #28a745, #20c997)';
    button.innerHTML = `<i class="fas fa-check"></i> ${text}`;
    button.style.cursor = 'default';
}

function setButtonError(button, text) {
    if (!button) return;
    button.disabled = true;
    button.style.background = 'linear-gradient(135deg, #dc3545, #c82333)';
    button.innerHTML = `<i class="fas fa-exclamation-triangle"></i> ${text}`;
    button.style.cursor = 'default';
}

function resetButton(button, text) {
    if (!button) return;
    button.disabled = false;
    button.style.opacity = '';
    button.style.background = '';
    button.style.cursor = '';
    
    // Restore original content based on button type
    if (button.classList.contains('btn-google')) {
        button.innerHTML = `<i class="fab fa-google"></i> ${text}`;
    } else if (text.includes('Sign In')) {
        button.innerHTML = `<i class="fas fa-sign-in-alt"></i> ${text}`;
    } else if (text.includes('Create')) {
        button.innerHTML = `<i class="fas fa-user-plus"></i> ${text}`;
    } else {
        button.innerHTML = text;
    }
}

// Password reset function
async function resetPassword() {
    const email = document.getElementById('loginEmail').value;
    
    if (!email) {
        showErrorMessage('Please enter your email first');
        return;
    }
    
    showLoading(true);
    
    try {
        await auth.sendPasswordResetEmail(email);
        showSuccessMessage('Password reset link sent to your email');
    } catch (error) {
        console.error('Password reset error:', error);
        handleAuthError(error);
    } finally {
        showLoading(false);
    }
}

// Save user data to Firestore
async function saveUserToFirestore(user, displayName) {
    if (!db) return;
    
    try {
        const userData = {
            uid: user.uid,
            email: user.email,
            displayName: displayName || user.displayName || '',
            photoURL: user.photoURL || '',
            emailVerified: user.emailVerified,
            lastLoginAt: firebase.firestore.FieldValue.serverTimestamp(),
            createdAt: firebase.firestore.FieldValue.serverTimestamp(),
            role: 'user',
            coursesAccessed: [],
            cpaCompletions: 0
        };
        
        await db.collection('users').doc(user.uid).set(userData, { merge: true });
        console.log('User data saved to Firestore');
        
    } catch (error) {
        console.error('Error saving user data:', error);
    }
}

// Save user data locally
function saveUserData(user) {
    const userData = {
        uid: user.uid,
        email: user.email,
        displayName: user.displayName || '',
        photoURL: user.photoURL || '',
        emailVerified: user.emailVerified
    };
    
    localStorage.setItem('currentUser', JSON.stringify(userData));
}

// Switch between tabs
function switchTab(tabName) {
    // Remove active class from all buttons and forms
    document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
    document.querySelectorAll('.auth-form').forEach(form => form.classList.remove('active'));
    
    // Add active class to selected tab
    if (event && event.target) {
        event.target.classList.add('active');
    } else {
        // Fallback if event is not available
        const tabBtn = document.querySelector(`[onclick="switchTab('${tabName}')"]`);
        if (tabBtn) tabBtn.classList.add('active');
    }
    
    if (tabName === 'login') {
        document.getElementById('loginForm').classList.add('active');
    } else {
        document.getElementById('registerForm').classList.add('active');
    }
    
    // Clear messages
    hideMessages();
}

// Handle authentication errors
function handleAuthError(error) {
    let message = 'An unexpected error occurred';
    
    switch (error.code) {
        case 'auth/user-not-found':
            message = 'No account found with this email';
            break;
        case 'auth/wrong-password':
            message = 'Incorrect password';
            break;
        case 'auth/email-already-in-use':
            message = 'This email is already registered';
            break;
        case 'auth/weak-password':
            message = 'Password is too weak';
            break;
        case 'auth/invalid-email':
            message = 'Invalid email address';
            break;
        case 'auth/user-disabled':
            message = 'This account has been disabled';
            break;
        case 'auth/too-many-requests':
            message = 'Too many attempts, please try again later';
            break;
        case 'auth/network-request-failed':
            message = 'Network connection error';
            break;
        case 'auth/invalid-credential':
            message = 'Invalid email or password';
            break;
        default:
            message = error.message || 'An unexpected error occurred';
    }
    
    showErrorMessage(message);
}

// Show error message
function showErrorMessage(message) {
    const errorDiv = document.getElementById('errorMessage');
    const successDiv = document.getElementById('successMessage');
    
    if (successDiv) successDiv.style.display = 'none';
    if (errorDiv) {
        errorDiv.textContent = message;
        errorDiv.style.display = 'block';
        
        // Auto-hide after 5 seconds
        setTimeout(() => {
            errorDiv.style.display = 'none';
        }, 5000);
    }
}

// Show success message
function showSuccessMessage(message) {
    const errorDiv = document.getElementById('errorMessage');
    const successDiv = document.getElementById('successMessage');
    
    if (errorDiv) errorDiv.style.display = 'none';
    if (successDiv) {
        successDiv.textContent = message;
        successDiv.style.display = 'block';
        
        // Auto-hide after 5 seconds
        setTimeout(() => {
            successDiv.style.display = 'none';
        }, 5000);
    }
}

// Hide all messages
function hideMessages() {
    const errorDiv = document.getElementById('errorMessage');
    const successDiv = document.getElementById('successMessage');
    
    if (errorDiv) errorDiv.style.display = 'none';
    if (successDiv) successDiv.style.display = 'none';
}

// Show/hide loading indicator
function showLoading(show) {
    const loadingDiv = document.getElementById('loading');
    if (loadingDiv) {
        loadingDiv.style.display = show ? 'block' : 'none';
    }
    
    // Don't disable buttons globally - let individual functions handle this
}

// Check authentication state for other pages
function checkAuthState() {
    return new Promise((resolve) => {
        if (typeof firebase !== 'undefined' && firebase.auth) {
            const unsubscribe = firebase.auth().onAuthStateChanged(function(user) {
                unsubscribe();
                resolve(user);
            });
        } else {
            resolve(null);
        }
    });
}

// Sign out function
async function signOut() {
    try {
        await auth.signOut();
        localStorage.removeItem('currentUser');
        console.log('Signed out successfully');
        window.location.href = 'login.html';
    } catch (error) {
        console.error('Sign out error:', error);
    }
}

// Export functions for global use
window.checkAuthState = checkAuthState;
window.signOut = signOut;
window.switchTab = switchTab;
window.signInWithGoogle = signInWithGoogle;
window.resetPassword = resetPassword;