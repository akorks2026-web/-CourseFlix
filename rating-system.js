// Rating and Review System for CourseFlix AI
class RatingReviewSystem {
    constructor() {
        this.db = null;
        this.auth = null;
        this.currentUser = null;
        this.init();
    }
    
    init() {
        // Wait for Firebase to be ready
        if (typeof firebase !== 'undefined') {
            this.db = firebase.firestore();
            this.auth = firebase.auth();
            this.setupAuthListener();
        } else {
            // Retry after a short delay
            setTimeout(() => this.init(), 500);
        }
    }
    
    setupAuthListener() {
        this.auth.onAuthStateChanged((user) => {
            this.currentUser = user;
        });
    }
    
    // Submit a rating and review
    async submitRating(courseId, rating, reviewText = '') {
        if (!this.currentUser) {
            showErrorMessage('يجب تسجيل الدخول لإضافة تقييم');
            return false;
        }
        
        if (rating < 1 || rating > 5) {
            showErrorMessage('التقييم يجب أن يكون بين 1 و 5 نجوم');
            return false;
        }
        
        try {
            const reviewData = {
                userId: this.currentUser.uid,
                userName: this.currentUser.displayName || this.extractNameFromEmail(this.currentUser.email),
                userEmail: this.currentUser.email,
                courseId: courseId,
                rating: rating,
                reviewText: reviewText.trim(),
                timestamp: firebase.firestore.FieldValue.serverTimestamp(),
                helpful: 0,
                reported: false,
                approved: false, // إضافة نظام الموافقة
                approvedBy: null,
                approvedAt: null,
                status: 'pending' // pending, approved, rejected
            };
            
            // Add the review to Firestore
            const docRef = await this.db.collection('reviews').add(reviewData);
            
            // Update course rating statistics
            await this.updateCourseRatingStats(courseId);
            
            showSuccessMessage('تم إرسال تقييمك بنجاح! سيظهر بعد مراجعة الإدارة.');
            return true;
        } catch (error) {
            console.error('Error submitting rating:', error);
            showErrorMessage('حدث خطأ أثناء إضافة التقييم');
            return false;
        }
    }
    
    // Update course rating statistics (only approved reviews)
    async updateCourseRatingStats(courseId) {
        try {
            const reviewsSnapshot = await this.db.collection('reviews')
                .where('courseId', '==', courseId)
                .where('approved', '==', true) // فقط التقييمات الموافق عليها
                .get();
            
            let totalRating = 0;
            let ratingCounts = {1: 0, 2: 0, 3: 0, 4: 0, 5: 0};
            let totalReviews = 0;
            
            reviewsSnapshot.forEach(doc => {
                const review = doc.data();
                totalRating += review.rating;
                ratingCounts[review.rating]++;
                totalReviews++;
            });
            
            const averageRating = totalReviews > 0 ? (totalRating / totalReviews) : 0;
            
            // Update course document with rating statistics
            await this.db.collection('courses').doc(courseId).update({
                averageRating: parseFloat(averageRating.toFixed(1)),
                totalReviews: totalReviews,
                ratingCounts: ratingCounts,
                lastRatingUpdate: firebase.firestore.FieldValue.serverTimestamp()
            });
            
        } catch (error) {
            console.error('Error updating course rating stats:', error);
        }
    }
    
    // Get reviews for a course (only approved ones for public display)
    async getCourseReviews(courseId, limit = 10, offset = 0, includeApprovalStatus = false) {
        try {
            let query = this.db.collection('reviews')
                .where('courseId', '==', courseId);
            
            // إذا لم نكن في لوحة الإدارة، اعرض الموافق عليه فقط
            if (!includeApprovalStatus) {
                query = query.where('approved', '==', true);
            }
            
            const reviewsSnapshot = await query
                .orderBy('timestamp', 'desc')
                .limit(limit)
                .offset(offset)
                .get();
            
            const reviews = [];
            reviewsSnapshot.forEach(doc => {
                reviews.push({
                    id: doc.id,
                    ...doc.data()
                });
            });
            
            return reviews;
        } catch (error) {
            console.error('Error getting course reviews:', error);
            return [];
        }
    }
    
    // Check if user has already reviewed a course
    async hasUserReviewed(courseId) {
        if (!this.currentUser) return false;
        
        try {
            const reviewSnapshot = await this.db.collection('reviews')
                .where('courseId', '==', courseId)
                .where('userId', '==', this.currentUser.uid)
                .get();
            
            return !reviewSnapshot.empty;
        } catch (error) {
            console.error('Error checking user review:', error);
            return false;
        }
    }
    
    // Get user's review for a course
    async getUserReview(courseId) {
        if (!this.currentUser) return null;
        
        try {
            const reviewSnapshot = await this.db.collection('reviews')
                .where('courseId', '==', courseId)
                .where('userId', '==', this.currentUser.uid)
                .get();
            
            if (!reviewSnapshot.empty) {
                const doc = reviewSnapshot.docs[0];
                return {
                    id: doc.id,
                    ...doc.data()
                };
            }
            return null;
        } catch (error) {
            console.error('Error getting user review:', error);
            return null;
        }
    }
    
    // Mark review as helpful
    async markReviewHelpful(reviewId) {
        if (!this.currentUser) {
            showErrorMessage('يجب تسجيل الدخول للتفاعل مع المراجعات');
            return false;
        }
        
        try {
            await this.db.collection('reviews').doc(reviewId).update({
                helpful: firebase.firestore.FieldValue.increment(1)
            });
            
            showSuccessMessage('تم تسجيل إعجابك بالمراجعة');
            return true;
        } catch (error) {
            console.error('Error marking review helpful:', error);
            showErrorMessage('حدث خطأ أثناء التفاعل مع المراجعة');
            return false;
        }
    }
    
    // Create rating modal
    createRatingModal(courseId, courseTitle) {
        const modal = document.createElement('div');
        modal.id = 'ratingModal';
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
                margin: 5% auto;
                padding: 2rem;
                border: 1px solid rgba(255, 255, 255, 0.2);
                border-radius: 20px;
                width: 90%;
                max-width: 500px;
                color: white;
                max-height: 80vh;
                overflow-y: auto;
            ">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 2rem;">
                    <h3 style="margin: 0; color: #007BFF;">تقييم الكورس</h3>
                    <span class="close-rating" style="color: #888; font-size: 2rem; cursor: pointer;">&times;</span>
                </div>
                
                <div style="text-align: center; margin-bottom: 2rem;">
                    <h4 style="margin-bottom: 1rem; color: #ffffff;">${courseTitle}</h4>
                    <p style="color: #b0b0b0;">ما رأيك في هذا الكورس؟</p>
                </div>
                
                <div class="rating-section" style="text-align: center; margin-bottom: 2rem;">
                    <div class="star-rating" style="font-size: 2rem; margin-bottom: 1rem;">
                        <span class="star" data-rating="1">⭐</span>
                        <span class="star" data-rating="2">⭐</span>
                        <span class="star" data-rating="3">⭐</span>
                        <span class="star" data-rating="4">⭐</span>
                        <span class="star" data-rating="5">⭐</span>
                    </div>
                    <p id="ratingText" style="color: #007BFF; font-weight: 600;">اختر تقييمك</p>
                </div>
                
                <div class="review-section" style="margin-bottom: 2rem;">
                    <label style="display: block; margin-bottom: 0.5rem; font-weight: 600;">مراجعة (اختيارية):</label>
                    <textarea id="reviewText" placeholder="شاركنا رأيك التفصيلي في الكورس..." style="
                        width: 100%;
                        height: 100px;
                        padding: 12px;
                        border: 1px solid rgba(255, 255, 255, 0.3);
                        border-radius: 8px;
                        background: rgba(255, 255, 255, 0.1);
                        color: white;
                        resize: vertical;
                        font-family: inherit;
                    "></textarea>
                </div>
                
                <div style="display: flex; gap: 1rem; justify-content: center;">
                    <button id="submitRating" class="btn" style="
                        background: #007BFF;
                        color: white;
                        border: none;
                        padding: 12px 24px;
                        border-radius: 50px;
                        cursor: pointer;
                        font-weight: 600;
                        opacity: 0.5;
                        pointer-events: none;
                    ">إرسال التقييم</button>
                    <button class="cancel-rating btn" style="
                        background: transparent;
                        color: #bbb;
                        border: 2px solid rgba(255, 255, 255, 0.3);
                        padding: 10px 22px;
                        border-radius: 50px;
                        cursor: pointer;
                        font-weight: 600;
                    ">إلغاء</button>
                </div>
            </div>
        `;
        
        // Add event listeners
        this.setupRatingModalEvents(modal, courseId);
        
        return modal;
    }
    
    // Setup rating modal events
    setupRatingModalEvents(modal, courseId) {
        let selectedRating = 0;
        
        // Star rating interaction
        const stars = modal.querySelectorAll('.star');
        const ratingText = modal.querySelector('#ratingText');
        const submitBtn = modal.querySelector('#submitRating');
        
        const ratingTexts = {
            1: 'ضعيف جداً',
            2: 'ضعيف',
            3: 'متوسط',
            4: 'جيد',
            5: 'ممتاز'
        };
        
        stars.forEach(star => {
            star.addEventListener('mouseenter', () => {
                const rating = parseInt(star.dataset.rating);
                this.highlightStars(stars, rating);
            });
            
            star.addEventListener('mouseleave', () => {
                this.highlightStars(stars, selectedRating);
            });
            
            star.addEventListener('click', () => {
                selectedRating = parseInt(star.dataset.rating);
                this.highlightStars(stars, selectedRating);
                ratingText.textContent = ratingTexts[selectedRating];
                
                // Enable submit button
                submitBtn.style.opacity = '1';
                submitBtn.style.pointerEvents = 'auto';
            });
        });
        
        // Submit rating
        submitBtn.addEventListener('click', async () => {
            if (selectedRating === 0) return;
            
            const reviewText = modal.querySelector('#reviewText').value;
            submitBtn.textContent = 'جاري الإرسال...';
            submitBtn.disabled = true;
            
            const success = await this.submitRating(courseId, selectedRating, reviewText);
            if (success) {
                modal.remove();
                // Refresh course reviews if visible
                this.refreshCourseReviews(courseId);
            } else {
                submitBtn.textContent = 'إرسال التقييم';
                submitBtn.disabled = false;
            }
        });
        
        // Close modal events
        modal.querySelector('.close-rating').addEventListener('click', () => {
            modal.remove();
        });
        
        modal.querySelector('.cancel-rating').addEventListener('click', () => {
            modal.remove();
        });
        
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.remove();
            }
        });
    }
    
    // Highlight stars
    highlightStars(stars, rating) {
        stars.forEach((star, index) => {
            if (index < rating) {
                star.style.color = '#ffd700';
                star.style.textShadow = '0 0 10px rgba(255, 215, 0, 0.5)';
            } else {
                star.style.color = '#666';
                star.style.textShadow = 'none';
            }
        });
    }
    
    // Show rating modal
    async showRatingModal(courseId, courseTitle) {
        if (!this.currentUser) {
            showErrorMessage('يجب تسجيل الدخول لإضافة تقييم');
            return;
        }
        
        // Check if user already reviewed
        const hasReviewed = await this.hasUserReviewed(courseId);
        if (hasReviewed) {
            showWarningMessage('لقد قمت بتقييم هذا الكورس مسبقاً');
            return;
        }
        
        const modal = this.createRatingModal(courseId, courseTitle);
        document.body.appendChild(modal);
        modal.style.display = 'block';
    }
    
    // Create reviews display
    createReviewsDisplay(reviews, courseStats) {
        const container = document.createElement('div');
        container.className = 'course-reviews';
        container.style.cssText = `
            background: rgba(255, 255, 255, 0.05);
            border-radius: 15px;
            padding: 2rem;
            margin: 2rem 0;
            border: 1px solid rgba(255, 255, 255, 0.1);
        `;
        
        // Reviews header with statistics
        const statsHtml = courseStats ? `
            <div class="rating-stats" style="display: flex; align-items: center; gap: 2rem; margin-bottom: 2rem; flex-wrap: wrap;">
                <div class="average-rating" style="text-align: center;">
                    <div style="font-size: 3rem; font-weight: bold; color: #ffd700;">${courseStats.averageRating || 0}</div>
                    <div class="stars" style="font-size: 1.5rem; color: #ffd700; margin: 0.5rem 0;">
                        ${'⭐'.repeat(Math.round(courseStats.averageRating || 0))}
                    </div>
                    <div style="color: #b0b0b0;">${courseStats.totalReviews || 0} تقييم</div>
                </div>
                <div class="rating-breakdown" style="flex: 1; min-width: 200px;">
                    ${this.createRatingBreakdown(courseStats.ratingCounts || {})}
                </div>
            </div>
        ` : '';
        
        const reviewsHtml = reviews.length > 0 ? reviews.map(review => `
            <div class="review-item" style="
                background: rgba(255, 255, 255, 0.05);
                border-radius: 10px;
                padding: 1.5rem;
                margin-bottom: 1rem;
                border-left: 3px solid #007BFF;
            ">
                <div class="review-header" style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem;">
                    <div class="reviewer-info">
                        <div style="font-weight: 600; color: #ffffff;">${review.userName}</div>
                        <div style="color: #b0b0b0; font-size: 0.9rem;">${this.formatDate(review.timestamp)}</div>
                    </div>
                    <div class="review-rating" style="color: #ffd700; font-size: 1.2rem;">
                        ${'⭐'.repeat(review.rating)}
                    </div>
                </div>
                ${review.reviewText ? `
                    <div class="review-text" style="color: #e0e0e0; line-height: 1.6; margin-bottom: 1rem;">
                        ${review.reviewText}
                    </div>
                ` : ''}
                <div class="review-actions" style="display: flex; align-items: center; gap: 1rem;">
                    <button class="helpful-btn" onclick="ratingSystem.markReviewHelpful('${review.id}')" style="
                        background: transparent;
                        border: 1px solid rgba(255, 255, 255, 0.3);
                        color: #b0b0b0;
                        padding: 5px 10px;
                        border-radius: 15px;
                        cursor: pointer;
                        font-size: 0.8rem;
                    ">
                        👍 مفيد (${review.helpful || 0})
                    </button>
                </div>
            </div>
        `).join('') : '<div style="text-align: center; color: #b0b0b0; padding: 2rem;">لا توجد مراجعات بعد</div>';
        
        container.innerHTML = `
            <div class="reviews-header" style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 2rem;">
                <h3 style="color: #007BFF; margin: 0;">التقييمات والمراجعات</h3>
                <button id="addReviewBtn" class="btn" style="
                    background: #007BFF;
                    color: white;
                    border: none;
                    padding: 8px 16px;
                    border-radius: 20px;
                    cursor: pointer;
                    font-size: 0.9rem;
                ">إضافة تقييم</button>
            </div>
            ${statsHtml}
            <div class="reviews-list">
                ${reviewsHtml}
            </div>
        `;
        
        return container;
    }
    
    // Create rating breakdown bars
    createRatingBreakdown(ratingCounts) {
        const total = Object.values(ratingCounts).reduce((sum, count) => sum + count, 0);
        let html = '';
        
        for (let i = 5; i >= 1; i--) {
            const count = ratingCounts[i] || 0;
            const percentage = total > 0 ? (count / total) * 100 : 0;
            
            html += `
                <div style="display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.3rem;">
                    <span style="width: 20px; color: #b0b0b0; font-size: 0.9rem;">${i}⭐</span>
                    <div style="flex: 1; background: rgba(255, 255, 255, 0.1); height: 8px; border-radius: 4px; overflow: hidden;">
                        <div style="background: #ffd700; height: 100%; width: ${percentage}%; transition: width 0.3s ease;"></div>
                    </div>
                    <span style="width: 30px; color: #b0b0b0; font-size: 0.8rem; text-align: right;">${count}</span>
                </div>
            `;
        }
        
        return html;
    }
    
    // Format date for display
    formatDate(timestamp) {
        if (!timestamp) return 'تاريخ غير محدد';
        
        const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
        const now = new Date();
        const diffTime = Math.abs(now - date);
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        
        if (diffDays === 1) return 'أمس';
        if (diffDays < 7) return `منذ ${diffDays} أيام`;
        if (diffDays < 30) return `منذ ${Math.ceil(diffDays / 7)} أسابيع`;
        if (diffDays < 365) return `منذ ${Math.ceil(diffDays / 30)} أشهر`;
        return `منذ ${Math.ceil(diffDays / 365)} سنوات`;
    }
    
    // Refresh course reviews
    async refreshCourseReviews(courseId) {
        const reviewsContainer = document.querySelector('.course-reviews');
        if (reviewsContainer) {
            // Get updated reviews and stats
            const reviews = await this.getCourseReviews(courseId);
            const courseDoc = await this.db.collection('courses').doc(courseId).get();
            const courseStats = courseDoc.exists ? courseDoc.data() : null;
            
            // Replace the reviews display
            const newReviewsDisplay = this.createReviewsDisplay(reviews, courseStats);
            reviewsContainer.parentNode.replaceChild(newReviewsDisplay, reviewsContainer);
            
            // Re-attach event listeners
            this.attachReviewsEvents(courseId);
        }
    }
    
    // Attach events to reviews display
    attachReviewsEvents(courseId, courseTitle) {
        const addReviewBtn = document.getElementById('addReviewBtn');
        if (addReviewBtn) {
            addReviewBtn.addEventListener('click', () => {
                this.showRatingModal(courseId, courseTitle);
            });
        }
    }
    
    // Extract name from email
    extractNameFromEmail(email) {
        if (!email) return 'مستخدم';
        const namepart = email.split('@')[0];
        return namepart.replace(/[._]/g, ' ')
                      .replace(/\b\w/g, l => l.toUpperCase());
    }
    
    // === وظائف إدارة الموافقة (للإدارة فقط) ===
    
    // Get all pending reviews for admin approval
    async getPendingReviews() {
        try {
            const reviewsSnapshot = await this.db.collection('reviews')
                .where('status', '==', 'pending')
                .orderBy('timestamp', 'desc')
                .get();
            
            const reviews = [];
            reviewsSnapshot.forEach(doc => {
                reviews.push({
                    id: doc.id,
                    ...doc.data()
                });
            });
            
            return reviews;
        } catch (error) {
            console.error('Error getting pending reviews:', error);
            return [];
        }
    }
    
    // Get all reviews with their approval status (for admin)
    async getAllReviewsForAdmin(limit = 50) {
        try {
            const reviewsSnapshot = await this.db.collection('reviews')
                .orderBy('timestamp', 'desc')
                .limit(limit)
                .get();
            
            const reviews = [];
            reviewsSnapshot.forEach(doc => {
                reviews.push({
                    id: doc.id,
                    ...doc.data()
                });
            });
            
            return reviews;
        } catch (error) {
            console.error('Error getting all reviews:', error);
            return [];
        }
    }
    
    // Approve a review
    async approveReview(reviewId, adminUserId) {
        try {
            await this.db.collection('reviews').doc(reviewId).update({
                approved: true,
                status: 'approved',
                approvedBy: adminUserId,
                approvedAt: firebase.firestore.FieldValue.serverTimestamp()
            });
            
            // Update course statistics
            const reviewDoc = await this.db.collection('reviews').doc(reviewId).get();
            if (reviewDoc.exists) {
                const reviewData = reviewDoc.data();
                await this.updateCourseRatingStats(reviewData.courseId);
            }
            
            return true;
        } catch (error) {
            console.error('Error approving review:', error);
            return false;
        }
    }
    
    // Reject a review
    async rejectReview(reviewId, adminUserId, reason = '') {
        try {
            await this.db.collection('reviews').doc(reviewId).update({
                approved: false,
                status: 'rejected',
                rejectedBy: adminUserId,
                rejectedAt: firebase.firestore.FieldValue.serverTimestamp(),
                rejectionReason: reason
            });
            
            return true;
        } catch (error) {
            console.error('Error rejecting review:', error);
            return false;
        }
    }
    
    // Bulk approve reviews
    async bulkApproveReviews(reviewIds, adminUserId) {
        try {
            const batch = this.db.batch();
            
            reviewIds.forEach(reviewId => {
                const reviewRef = this.db.collection('reviews').doc(reviewId);
                batch.update(reviewRef, {
                    approved: true,
                    status: 'approved',
                    approvedBy: adminUserId,
                    approvedAt: firebase.firestore.FieldValue.serverTimestamp()
                });
            });
            
            await batch.commit();
            
            // Update course statistics for affected courses
            const affectedCourses = new Set();
            for (const reviewId of reviewIds) {
                const reviewDoc = await this.db.collection('reviews').doc(reviewId).get();
                if (reviewDoc.exists) {
                    affectedCourses.add(reviewDoc.data().courseId);
                }
            }
            
            // Update stats for each affected course
            for (const courseId of affectedCourses) {
                await this.updateCourseRatingStats(courseId);
            }
            
            return true;
        } catch (error) {
            console.error('Error bulk approving reviews:', error);
            return false;
        }
    }
    
    // Get review statistics for admin dashboard
    async getReviewStatistics() {
        try {
            const allReviews = await this.db.collection('reviews').get();
            const stats = {
                total: 0,
                pending: 0,
                approved: 0,
                rejected: 0,
                today: 0,
                thisWeek: 0,
                thisMonth: 0
            };
            
            const now = new Date();
            const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
            const weekStart = new Date(now.setDate(now.getDate() - now.getDay()));
            const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
            
            allReviews.forEach(doc => {
                const review = doc.data();
                stats.total++;
                
                // Count by status
                if (review.status === 'pending') stats.pending++;
                else if (review.status === 'approved') stats.approved++;
                else if (review.status === 'rejected') stats.rejected++;
                
                // Count by time period
                if (review.timestamp) {
                    const reviewDate = review.timestamp.toDate();
                    if (reviewDate >= todayStart) stats.today++;
                    if (reviewDate >= weekStart) stats.thisWeek++;
                    if (reviewDate >= monthStart) stats.thisMonth++;
                }
            });
            
            return stats;
        } catch (error) {
            console.error('Error getting review statistics:', error);
            return null;
        }
    }
}

// Initialize rating system
const ratingSystem = new RatingReviewSystem();

// Export for global use
window.ratingSystem = ratingSystem;

// Helper functions for UI feedback
function showSuccessMessage(message) {
    if (window.showNotification) {
        window.showNotification(message, 'success');
    } else if (typeof alert !== 'undefined') {
        alert(message);
    } else {
        console.log('Success:', message);
    }
}

function showErrorMessage(message) {
    if (window.showNotification) {
        window.showNotification(message, 'error');
    } else if (typeof alert !== 'undefined') {
        alert(message);
    } else {
        console.error('Error:', message);
    }
}

function showWarningMessage(message) {
    if (window.showNotification) {
        window.showNotification(message, 'warning');
    } else if (typeof alert !== 'undefined') {
        alert(message);
    } else {
        console.warn('Warning:', message);
    }
}