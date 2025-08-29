// Courses Page Script - Enhanced with Firestore Integration
let allCourses = [];
let filteredCourses = [];
let currentPage = 1;
const coursesPerPage = 6;
let currentFilters = {
    search: '',
    category: 'all',
    difficulty: 'all',
    duration: 'all'
};

// Course categories
const categories = [
    { id: 'ai', name: 'Artificial Intelligence', icon: 'fas fa-robot' },
    { id: 'marketing', name: 'Digital Marketing', icon: 'fas fa-bullhorn' },
    { id: 'development', name: 'Programming & Development', icon: 'fas fa-code' },
    { id: 'design', name: 'Design', icon: 'fas fa-palette' },
    { id: 'business', name: 'Business & Entrepreneurship', icon: 'fas fa-briefcase' },
    { id: 'data', name: 'Data Science', icon: 'fas fa-chart-bar' }
];

// Initialize page
document.addEventListener('DOMContentLoaded', function() {
    checkUserAuthState();
    
    if (typeof firebase !== 'undefined') {
        loadCoursesFromFirestore();
    } else {
        setTimeout(() => {
            if (typeof firebase !== 'undefined') {
                loadCoursesFromFirestore();
            } else {
                loadFallbackCourses();
            }
        }, 1000);
    }
    
    setupEventListeners();
    loadCategories();
});

// Check authentication state
function checkUserAuthState() {
    if (typeof userManager !== 'undefined') {
        const user = userManager.getCurrentUser();
        updateUserInterface(user);
        return;
    }
    
    const userData = localStorage.getItem('currentUser');
    if (userData) {
        try {
            const user = JSON.parse(userData);
            updateUserInterface(user);
        } catch (error) {
            console.error('Error reading user data:', error);
            updateUserInterface(null);
        }
    } else {
        updateUserInterface(null);
    }
    
    if (typeof firebase !== 'undefined' && firebase.auth) {
        firebase.auth().onAuthStateChanged(function(user) {
            updateUserInterface(user);
            if (user) {
                const userData = {
                    uid: user.uid,
                    email: user.email,
                    displayName: user.displayName || '',
                    photoURL: user.photoURL || '',
                    emailVerified: user.emailVerified
                };
                localStorage.setItem('currentUser', JSON.stringify(userData));
            } else {
                localStorage.removeItem('currentUser');
            }
        });
    }
}

// Load courses from Firestore
function loadCoursesFromFirestore() {
    try {
        if (typeof db === 'undefined') {
            console.warn('Firestore database not available, waiting for initialization...');
            setTimeout(() => {
                if (typeof db !== 'undefined') {
                    loadCoursesFromFirestore();
                } else {
                    console.error('Firestore still not available, loading fallback courses');
                    loadFallbackCourses();
                }
            }, 2000);
            return;
        }

        showLoadingState();

        db.collection('courses')
            .orderBy('createdAt', 'desc')
            .get()
            .then(snapshot => {
                allCourses = [];
                
                snapshot.forEach(doc => {
                    const courseData = doc.data();
                    allCourses.push({
                        id: doc.id,
                        title: courseData.name || courseData.title,
                        description: courseData.description || 'Premium course content',
                        category: courseData.category || 'general',
                        difficulty: courseData.difficulty || 'intermediate',
                        duration: courseData.duration || 0,
                        students: courseData.students || 0,
                        icon: courseData.icon || 'fas fa-file-pdf',
                        imageLink: courseData.imageLink || '',
                        tag: courseData.featured ? 'featured' : 'standard',
                        downloadLink: courseData.downloadLink || '',
                        cpaLink: courseData.cpaLink || ''
                    });
                });

                console.log(`Loaded ${allCourses.length} courses from Firestore`);
                
                if (allCourses.length === 0) {
                    showEmptyCoursesState();
                } else {
                    filterAndRenderCourses();
                }
            })
            .catch(error => {
                console.error('Error loading courses from Firestore:', error);
                if (error.code === 'unavailable' || error.code === 'deadline-exceeded') {
                    loadFallbackCourses();
                } else {
                    showEmptyCoursesState();
                }
            });
    } catch (error) {
        console.error('Error setting up Firestore query:', error);
        showEmptyCoursesState();
    }
}

// Handle course click
function handleCourseClick(courseCard) {
    const courseId = courseCard.getAttribute('data-course');
    const course = allCourses.find(c => c.id === courseId);
    
    if (course) {
        if (!window.userManager || !window.userManager.isAuthenticated()) {
            window.userManager?.requireAuthForDownload(courseId, () => handleCourseClick(courseCard));
            return;
        }
        
        const cpaCompleted = JSON.parse(localStorage.getItem('cpaCompletions') || '{}');
        
        if (cpaCompleted[courseId]) {
            showCourseContent(course);
            return;
        }
        
        showCpaModal(course);
        
        courseCard.style.transform = 'scale(0.98)';
        setTimeout(() => {
            courseCard.style.transform = '';
        }, 150);
    }
}

// Show CPA modal
function showCpaModal(course) {
    const modal = document.getElementById('courseModal');
    const modalTitle = document.getElementById('modalTitle');
    
    if (modal && modalTitle) {
        modalTitle.textContent = course.title || course.name;
        
        const modalBody = modal.querySelector('.modal-body');
        if (modalBody) {
            modalBody.innerHTML = `
                <p>To access this premium course for free, please complete the human verification below:</p>
                <div class="verification-placeholder">
                    <i class="fas fa-shield-alt"></i>
                    <p>Human Verification Required</p>
                    <div class="cpa-content" id="cpaContent-${course.id}">
                        <div class="fake-cpa-demo" style="
                            border: 2px solid #007BFF; 
                            padding: 20px; 
                            border-radius: 10px; 
                            text-align: center;
                            background: rgba(0,123,255,0.1);
                        ">
                            <h4 style="color: #007BFF;">🤖 Verify You're Not a Robot</h4>
                            <p>Complete this step to access the course</p>
                            <button class="btn btn-primary" onclick="startCpaVerification('${course.id}')">
                                <i class="fas fa-check"></i>
                                Complete Verification
                            </button>
                            <p style="font-size: 0.8rem; color: #888; margin-top: 10px;">
                                ✅ 100% Safe | ✅ Completely Free | ✅ Instant Access
                            </p>
                        </div>
                    </div>
                </div>
                <div class="anti-bypass-notice" style="
                    margin-top: 15px; 
                    padding: 10px; 
                    background: rgba(255,107,107,0.1); 
                    border-radius: 8px;
                    text-align: center;
                ">
                    <small style="color: #ff6b6b;">
                        <i class="fas fa-exclamation-triangle"></i>
                        Warning: Attempting to bypass verification will result in permanent course access block
                    </small>
                </div>
            `;
        }
        
        modal.style.display = 'block';
        document.body.style.overflow = 'hidden';
    }
}

// Get course by ID utility function
function getCourseById(courseId) {
    if (allCourses && allCourses.length > 0) {
        const course = allCourses.find(c => c.id === courseId);
        if (course) return course;
    }
    
    const savedCourses = localStorage.getItem('coursesData');
    if (savedCourses) {
        try {
            const courses = JSON.parse(savedCourses);
            const course = courses.find(c => c.id === courseId);
            if (course) return course;
        } catch (e) {
            console.error('Error parsing saved courses:', e);
        }
    }
    
    return null;
}

// Show course content (after CPA completion)
async function showCourseContent(course) {
    if (!window.userManager || !window.userManager.isAuthenticated()) {
        window.userManager?.requireAuthForDownload(course.id, () => showCourseContent(course));
        return;
    }
    
    let reviews = [];
    let userReview = null;
    
    if (window.ratingSystem) {
        reviews = await window.ratingSystem.getCourseReviews(course.id, 5);
        userReview = await window.ratingSystem.getUserReview(course.id);
    }
    
    const modal = document.createElement('div');
    modal.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0,0,0,0.9);
        z-index: 10000;
        overflow-y: auto;
        backdrop-filter: blur(10px);
    `;
    
    const reviewFormHTML = !userReview ? `
        <div class="review-form" style="margin-top: 2rem; background: rgba(255,255,255,0.05); border-radius: 15px; padding: 1.5rem;">
            <h4 style="color: #007BFF; margin-bottom: 1rem;">Write Your Review</h4>
            <div class="star-rating" style="margin-bottom: 1rem;">
                ${Array(5).fill().map((_, i) => `
                    <i class="fas fa-star rating-star" data-rating="${i + 1}" style="color: #888; cursor: pointer; font-size: 1.5rem;" 
                       onclick="selectRating(${i + 1})"></i>
                `).join('')}
            </div>
            <textarea id="reviewComment" placeholder="Share your thoughts..." style="width: 100%; height: 100px; padding: 12px; background: rgba(255,255,255,0.1); border: 1px solid rgba(255,255,255,0.2); border-radius: 8px; color: #ffffff;"></textarea>
            <button id="submitReview" onclick="submitCourseReview('${course.id}')" style="background: #28a745; color: white; border: none; padding: 10px 20px; border-radius: 25px; cursor: pointer; margin-top: 1rem;">Submit Review</button>
        </div>
    ` : '';
    
    modal.innerHTML = `
        <div style="background: linear-gradient(135deg, #1a1a2e, #16213e); margin: 2% auto; padding: 2rem; border-radius: 20px; width: 90%; max-width: 800px; color: white;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 2rem;">
                <h2 style="margin: 0; color: #007BFF;">Course Unlocked!</h2>
                <span onclick="closeCourseContentModal()" style="color: #888; font-size: 2rem; cursor: pointer;">&times;</span>
            </div>
            
            <div style="text-align: center; margin-bottom: 2rem;">
                <h3>${course.title || course.name}</h3>
                <p style="color: #b0b0b0;">${course.description || 'Premium course content now available.'}</p>
                
                <div style="display: flex; gap: 15px; justify-content: center; margin: 2rem 0;">
                    <button onclick="downloadCourseContent('${course.id}')" style="background: linear-gradient(135deg, #007BFF, #17A2B8); color: white; border: none; padding: 15px 30px; border-radius: 50px; cursor: pointer; font-weight: 600;">
                        <i class="fas fa-download"></i> Download Course
                    </button>
                </div>
            </div>
            
            ${reviewFormHTML}
        </div>
    `;
    
    document.body.appendChild(modal);
    document.body.style.overflow = 'hidden';
    window.currentRating = 0;
}

// Rating functions
function selectRating(rating) {
    window.currentRating = rating;
    const stars = document.querySelectorAll('.rating-star');
    stars.forEach((star, index) => {
        star.style.color = index < rating ? '#ffc107' : '#888';
    });
}

async function submitCourseReview(courseId) {
    if (!window.ratingSystem || !window.currentRating) {
        alert('Please select a rating');
        return;
    }
    
    const comment = document.getElementById('reviewComment')?.value || '';
    const success = await window.ratingSystem.submitRating(courseId, window.currentRating, comment);
    
    if (success) {
        const reviewForm = document.querySelector('.review-form');
        if (reviewForm) {
            reviewForm.innerHTML = '<div style="text-align: center; padding: 2rem; color: #28a745;"><i class="fas fa-check-circle" style="font-size: 2rem;"></i><h4>Review Submitted!</h4></div>';
        }
    }
}

function downloadCourseContent(courseId) {
    const course = getCourseById(courseId);
    if (course && course.downloadLink) {
        window.open(course.downloadLink, '_blank');
    } else {
        alert('Download link not available');
    }
}

function closeCourseContentModal() {
    const modals = document.querySelectorAll('[style*="position: fixed"]');
    modals.forEach(modal => {
        if (modal.innerHTML && modal.innerHTML.includes('Course Unlocked')) {
            modal.remove();
        }
    });
    document.body.style.overflow = 'auto';
}

// Other essential functions would be added here...
// Simplified for space constraints

function loadFallbackCourses() {
    console.log('Loading fallback courses...');
    allCourses = [];
    filterAndRenderCourses();
}

function showLoadingState() {
    const coursesGrid = document.getElementById('coursesGrid');
    if (coursesGrid) {
        coursesGrid.innerHTML = '<div style="text-align: center; padding: 2rem; color: #b0b0b0;">Loading courses...</div>';
    }
}

function showEmptyCoursesState() {
    const coursesGrid = document.getElementById('coursesGrid');
    if (coursesGrid) {
        coursesGrid.innerHTML = '<div style="text-align: center; padding: 2rem; color: #b0b0b0;">No courses available</div>';
    }
}

function filterAndRenderCourses() {
    // Basic implementation
    console.log('Filtering and rendering courses...');
}

function setupEventListeners() {
    // Basic setup
    console.log('Setting up event listeners...');
}

function loadCategories() {
    // Basic implementation
    console.log('Loading categories...');
}

function updateUserInterface(user) {
    // Basic implementation
    console.log('Updating user interface for:', user);
}

function closeModal() {
    const modal = document.getElementById('courseModal');
    if (modal) {
        modal.style.display = 'none';
        document.body.style.overflow = 'auto';
    }
}