// Review Moderation System for Admin Panel
class ReviewModerationSystem {
    constructor() {
        this.db = null;
        this.currentAdmin = null;
        this.init();
    }
    
    init() {
        if (typeof firebase !== 'undefined') {
            this.db = firebase.firestore();
            this.auth = firebase.auth();
            this.setupAuthListener();
        } else {
            setTimeout(() => this.init(), 500);
        }
    }
    
    setupAuthListener() {
        this.auth.onAuthStateChanged((user) => {
            this.currentAdmin = user;
        });
    }
    
    // Create review moderation interface
    createModerationInterface() {
        return `
            <div class="moderation-controls" style="margin-bottom: 2rem;">
                <div style="display: flex; gap: 1rem; align-items: center; flex-wrap: wrap;">
                    <button id="loadPendingReviews" class="btn btn-primary">
                        <i class="fas fa-clock"></i> المراجعات المعلقة (<span id="pendingCount">0</span>)
                    </button>
                    <button id="loadAllReviews" class="btn btn-secondary">
                        <i class="fas fa-list"></i> جميع المراجعات
                    </button>
                    <button id="bulkApprove" class="btn btn-success" style="display: none;">
                        <i class="fas fa-check-double"></i> موافقة مجمعة
                    </button>
                    <button id="refreshStats" class="btn btn-outline">
                        <i class="fas fa-sync"></i> تحديث الإحصائيات
                    </button>
                </div>
                
                <div class="moderation-stats" style="margin-top: 1rem; display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 1rem;">
                    <div class="stat-card" style="background: rgba(255, 215, 0, 0.1); border: 1px solid rgba(255, 215, 0, 0.3); border-radius: 8px; padding: 1rem; text-align: center;">
                        <div style="font-size: 1.5rem; font-weight: bold; color: #ffd700;" id="totalReviews">0</div>
                        <div style="color: #b0b0b0; font-size: 0.9rem;">إجمالي المراجعات</div>
                    </div>
                    <div class="stat-card" style="background: rgba(255, 193, 7, 0.1); border: 1px solid rgba(255, 193, 7, 0.3); border-radius: 8px; padding: 1rem; text-align: center;">
                        <div style="font-size: 1.5rem; font-weight: bold; color: #ffc107;" id="pendingReviews">0</div>
                        <div style="color: #b0b0b0; font-size: 0.9rem;">في الانتظار</div>
                    </div>
                    <div class="stat-card" style="background: rgba(40, 167, 69, 0.1); border: 1px solid rgba(40, 167, 69, 0.3); border-radius: 8px; padding: 1rem; text-align: center;">
                        <div style="font-size: 1.5rem; font-weight: bold; color: #28a745;" id="approvedReviews">0</div>
                        <div style="color: #b0b0b0; font-size: 0.9rem;">موافق عليها</div>
                    </div>
                    <div class="stat-card" style="background: rgba(220, 53, 69, 0.1); border: 1px solid rgba(220, 53, 69, 0.3); border-radius: 8px; padding: 1rem; text-align: center;">
                        <div style="font-size: 1.5rem; font-weight: bold; color: #dc3545;" id="rejectedReviews">0</div>
                        <div style="color: #b0b0b0; font-size: 0.9rem;">مرفوضة</div>
                    </div>
                </div>
            </div>
            
            <div class="reviews-filters" style="margin-bottom: 2rem;">
                <div style="display: flex; gap: 1rem; align-items: center; flex-wrap: wrap;">
                    <select id="statusFilter" style="padding: 8px 12px; background: rgba(255, 255, 255, 0.1); border: 1px solid rgba(255, 255, 255, 0.2); border-radius: 6px; color: #ffffff;">
                        <option value="all">جميع الحالات</option>
                        <option value="pending">في الانتظار</option>
                        <option value="approved">موافق عليها</option>
                        <option value="rejected">مرفوضة</option>
                    </select>
                    <input type="text" id="searchReviews" placeholder="البحث في المراجعات..." style="padding: 8px 12px; background: rgba(255, 255, 255, 0.1); border: 1px solid rgba(255, 255, 255, 0.2); border-radius: 6px; color: #ffffff; min-width: 200px;">
                    <select id="courseFilter" style="padding: 8px 12px; background: rgba(255, 255, 255, 0.1); border: 1px solid rgba(255, 255, 255, 0.2); border-radius: 6px; color: #ffffff;">
                        <option value="all">جميع الكورسات</option>
                    </select>
                </div>
            </div>
            
            <div id="reviewsList" class="reviews-list">
                <!-- سيتم ملء المراجعات هنا -->
            </div>
        `;
    }
    
    // Create review card for moderation
    createReviewCard(review) {
        const statusColor = {
            'pending': '#ffc107',
            'approved': '#28a745',
            'rejected': '#dc3545'
        };
        
        const statusText = {
            'pending': 'في الانتظار',
            'approved': 'موافق عليها',
            'rejected': 'مرفوضة'
        };
        
        return `
            <div class="review-moderation-card" data-review-id="${review.id}" data-status="${review.status}" style="
                background: rgba(255, 255, 255, 0.05);
                border: 1px solid rgba(255, 255, 255, 0.1);
                border-radius: 12px;
                padding: 1.5rem;
                margin-bottom: 1rem;
                transition: all 0.3s ease;
                border-left: 4px solid ${statusColor[review.status] || '#666'};
            ">
                <div class="review-header" style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 1rem;">
                    <div class="reviewer-info">
                        <h4 style="color: #ffffff; margin: 0 0 0.5rem 0; font-size: 1.1rem;">${review.userName}</h4>
                        <div style="display: flex; gap: 1rem; align-items: center; flex-wrap: wrap;">
                            <span style="color: #b0b0b0; font-size: 0.9rem;">
                                <i class="fas fa-book"></i> ${review.courseId}
                            </span>
                            <span style="color: #b0b0b0; font-size: 0.9rem;">
                                <i class="fas fa-clock"></i> ${this.formatDate(review.timestamp)}
                            </span>
                            <span style="color: #ffd700; font-size: 1rem;">
                                ${'⭐'.repeat(review.rating)}
                            </span>
                        </div>
                    </div>
                    <div class="review-status">
                        <span class="status-badge" style="
                            background: ${statusColor[review.status] || '#666'}20;
                            color: ${statusColor[review.status] || '#666'};
                            padding: 4px 12px;
                            border-radius: 20px;
                            font-size: 0.8rem;
                            font-weight: 600;
                            border: 1px solid ${statusColor[review.status] || '#666'}40;
                        ">
                            ${statusText[review.status] || 'غير محدد'}
                        </span>
                    </div>
                </div>
                
                ${review.reviewText ? `
                    <div class="review-text" style="
                        background: rgba(255, 255, 255, 0.03);
                        border-radius: 8px;
                        padding: 1rem;
                        margin: 1rem 0;
                        color: #e0e0e0;
                        line-height: 1.6;
                        font-style: italic;
                        border-right: 3px solid #007BFF;
                    ">
                        "${review.reviewText}"
                    </div>
                ` : ''}
                
                <div class="review-actions" style="display: flex; gap: 0.5rem; align-items: center; flex-wrap: wrap; margin-top: 1rem;">
                    ${review.status === 'pending' ? `
                        <button class="approve-btn btn btn-success btn-small" data-review-id="${review.id}">
                            <i class="fas fa-check"></i> موافقة
                        </button>
                        <button class="reject-btn btn btn-danger btn-small" data-review-id="${review.id}">
                            <i class="fas fa-times"></i> رفض
                        </button>
                    ` : ''}
                    
                    ${review.status === 'approved' ? `
                        <button class="unapprove-btn btn btn-warning btn-small" data-review-id="${review.id}">
                            <i class="fas fa-undo"></i> إلغاء الموافقة
                        </button>
                    ` : ''}
                    
                    <button class="delete-review-btn btn btn-danger btn-small" data-review-id="${review.id}">
                        <i class="fas fa-trash"></i> حذف
                    </button>
                    
                    <button class="view-details-btn btn btn-outline btn-small" data-review-id="${review.id}">
                        <i class="fas fa-info-circle"></i> التفاصيل
                    </button>
                    
                    ${review.status === 'pending' ? `
                        <label class="bulk-select" style="margin-right: auto; display: flex; align-items: center; gap: 0.5rem; color: #b0b0b0;">
                            <input type="checkbox" class="review-checkbox" value="${review.id}" style="margin: 0;">
                            <span>تحديد للموافقة المجمعة</span>
                        </label>
                    ` : ''}
                </div>
                
                ${review.status === 'rejected' && review.rejectionReason ? `
                    <div class="rejection-reason" style="
                        background: rgba(220, 53, 69, 0.1);
                        border: 1px solid rgba(220, 53, 69, 0.3);
                        border-radius: 6px;
                        padding: 0.8rem;
                        margin-top: 1rem;
                        color: #ff6b6b;
                        font-size: 0.9rem;
                    ">
                        <strong>سبب الرفض:</strong> ${review.rejectionReason}
                    </div>
                ` : ''}
                
                ${review.status === 'approved' && review.approvedBy ? `
                    <div class="approval-info" style="
                        background: rgba(40, 167, 69, 0.1);
                        border: 1px solid rgba(40, 167, 69, 0.3);
                        border-radius: 6px;
                        padding: 0.8rem;
                        margin-top: 1rem;
                        color: #28a745;
                        font-size: 0.9rem;
                    ">
                        <strong>موافق عليها من:</strong> ${review.approvedBy} • ${this.formatDate(review.approvedAt)}
                    </div>
                ` : ''}
            </div>
        `;
    }
    
    // Initialize moderation interface
    async initializeModerationInterface() {
        const container = document.getElementById('reviewsModerationContainer');
        if (!container) return;
        
        container.innerHTML = this.createModerationInterface();
        this.attachModerationEvents();
        await this.loadReviewStatistics();
        await this.loadCourseFilter();
        await this.loadPendingReviews();
    }
    
    // Attach event listeners
    attachModerationEvents() {
        // Load pending reviews
        document.getElementById('loadPendingReviews')?.addEventListener('click', () => {
            this.loadPendingReviews();
        });
        
        // Load all reviews
        document.getElementById('loadAllReviews')?.addEventListener('click', () => {
            this.loadAllReviews();
        });
        
        // Bulk approve
        document.getElementById('bulkApprove')?.addEventListener('click', () => {
            this.bulkApproveSelected();
        });
        
        // Refresh stats
        document.getElementById('refreshStats')?.addEventListener('click', () => {
            this.loadReviewStatistics();
        });
        
        // Filters
        document.getElementById('statusFilter')?.addEventListener('change', (e) => {
            this.filterReviews();
        });
        
        document.getElementById('searchReviews')?.addEventListener('input', (e) => {
            this.filterReviews();
        });
        
        document.getElementById('courseFilter')?.addEventListener('change', (e) => {
            this.filterReviews();
        });
        
        // Review actions delegation
        document.getElementById('reviewsList')?.addEventListener('click', (e) => {
            const reviewId = e.target.dataset.reviewId;
            if (!reviewId) return;
            
            if (e.target.classList.contains('approve-btn')) {
                this.approveReview(reviewId);
            } else if (e.target.classList.contains('reject-btn')) {
                this.rejectReview(reviewId);
            } else if (e.target.classList.contains('unapprove-btn')) {
                this.unapproveReview(reviewId);
            } else if (e.target.classList.contains('delete-review-btn')) {
                this.deleteReview(reviewId);
            } else if (e.target.classList.contains('view-details-btn')) {
                this.viewReviewDetails(reviewId);
            }
        });
        
        // Bulk selection handling
        document.getElementById('reviewsList')?.addEventListener('change', (e) => {
            if (e.target.classList.contains('review-checkbox')) {
                this.updateBulkApproveButton();
            }
        });
    }
    
    // Format date for display
    formatDate(timestamp) {
        if (!timestamp) return 'تاريخ غير محدد';
        
        const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
        const options = {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        };
        return date.toLocaleDateString('ar-SA', options);
    }
    
    // Load review statistics
    async loadReviewStatistics() {
        if (!window.ratingSystem) return;
        
        const stats = await window.ratingSystem.getReviewStatistics();
        if (stats) {
            document.getElementById('totalReviews').textContent = stats.total;
            document.getElementById('pendingReviews').textContent = stats.pending;
            document.getElementById('approvedReviews').textContent = stats.approved;
            document.getElementById('rejectedReviews').textContent = stats.rejected;
            document.getElementById('pendingCount').textContent = stats.pending;
        }
    }
    
    // Load pending reviews
    async loadPendingReviews() {
        if (!window.ratingSystem) return;
        
        const reviews = await window.ratingSystem.getPendingReviews();
        this.displayReviews(reviews);
        document.getElementById('statusFilter').value = 'pending';
    }
    
    // Load all reviews
    async loadAllReviews() {
        if (!window.ratingSystem) return;
        
        const reviews = await window.ratingSystem.getAllReviewsForAdmin(100);
        this.displayReviews(reviews);
        document.getElementById('statusFilter').value = 'all';
    }
    
    // Display reviews
    displayReviews(reviews) {
        const container = document.getElementById('reviewsList');
        if (!container) return;
        
        if (reviews.length === 0) {
            container.innerHTML = `
                <div style="text-align: center; padding: 3rem; color: #b0b0b0;">
                    <i class="fas fa-inbox" style="font-size: 3rem; margin-bottom: 1rem; opacity: 0.5;"></i>
                    <p>لا توجد مراجعات للعرض</p>
                </div>
            `;
            return;
        }
        
        container.innerHTML = reviews.map(review => this.createReviewCard(review)).join('');
        this.updateBulkApproveButton();
    }
    
    // Load course filter options
    async loadCourseFilter() {
        try {
            const coursesSnapshot = await this.db.collection('courses').get();
            const courseFilter = document.getElementById('courseFilter');
            if (!courseFilter) return;
            
            const courses = [];
            coursesSnapshot.forEach(doc => {
                courses.push({
                    id: doc.id,
                    title: doc.data().title || doc.id
                });
            });
            
            courses.forEach(course => {
                const option = document.createElement('option');
                option.value = course.id;
                option.textContent = course.title;
                courseFilter.appendChild(option);
            });
        } catch (error) {
            console.error('Error loading course filter:', error);
        }
    }
    
    // Filter reviews
    filterReviews() {
        const statusFilter = document.getElementById('statusFilter')?.value || 'all';
        const searchTerm = document.getElementById('searchReviews')?.value.toLowerCase() || '';
        const courseFilter = document.getElementById('courseFilter')?.value || 'all';
        
        const reviewCards = document.querySelectorAll('.review-moderation-card');
        
        reviewCards.forEach(card => {
            const status = card.dataset.status;
            const text = card.textContent.toLowerCase();
            const courseId = card.querySelector('[data-review-id]')?.dataset.reviewId;
            
            let show = true;
            
            // Status filter
            if (statusFilter !== 'all' && status !== statusFilter) {
                show = false;
            }
            
            // Search filter
            if (searchTerm && !text.includes(searchTerm)) {
                show = false;
            }
            
            // Course filter
            if (courseFilter !== 'all' && !text.includes(courseFilter)) {
                show = false;
            }
            
            card.style.display = show ? 'block' : 'none';
        });
    }
    
    // Update bulk approve button visibility
    updateBulkApproveButton() {
        const checkedBoxes = document.querySelectorAll('.review-checkbox:checked');
        const bulkApproveBtn = document.getElementById('bulkApprove');
        
        if (bulkApproveBtn) {
            if (checkedBoxes.length > 0) {
                bulkApproveBtn.style.display = 'inline-flex';
                bulkApproveBtn.innerHTML = `<i class="fas fa-check-double"></i> موافقة مجمعة (${checkedBoxes.length})`;
            } else {
                bulkApproveBtn.style.display = 'none';
            }
        }
    }
    
    // Approve review
    async approveReview(reviewId) {
        if (!this.currentAdmin || !window.ratingSystem) return;
        
        const success = await window.ratingSystem.approveReview(reviewId, this.currentAdmin.uid);
        if (success) {
            showSuccessMessage('تم الموافقة على المراجعة بنجاح!');
            await this.refreshCurrentView();
        } else {
            showErrorMessage('حدث خطأ أثناء الموافقة على المراجعة');
        }
    }
    
    // Reject review
    async rejectReview(reviewId) {
        const reason = prompt('أدخل سبب الرفض (اختياري):');
        if (reason === null) return; // User cancelled
        
        if (!this.currentAdmin || !window.ratingSystem) return;
        
        const success = await window.ratingSystem.rejectReview(reviewId, this.currentAdmin.uid, reason);
        if (success) {
            showSuccessMessage('تم رفض المراجعة');
            await this.refreshCurrentView();
        } else {
            showErrorMessage('حدث خطأ أثناء رفض المراجعة');
        }
    }
    
    // Bulk approve selected reviews
    async bulkApproveSelected() {
        const checkedBoxes = document.querySelectorAll('.review-checkbox:checked');
        const reviewIds = Array.from(checkedBoxes).map(cb => cb.value);
        
        if (reviewIds.length === 0) return;
        
        const confirmed = confirm(`هل أنت متأكد من الموافقة على ${reviewIds.length} مراجعة؟`);
        if (!confirmed) return;
        
        if (!this.currentAdmin || !window.ratingSystem) return;
        
        const success = await window.ratingSystem.bulkApproveReviews(reviewIds, this.currentAdmin.uid);
        if (success) {
            showSuccessMessage(`تم الموافقة على ${reviewIds.length} مراجعة بنجاح!`);
            await this.refreshCurrentView();
        } else {
            showErrorMessage('حدث خطأ أثناء الموافقة المجمعة');
        }
    }
    
    // Delete review
    async deleteReview(reviewId) {
        const confirmed = confirm('هل أنت متأكد من حذف هذه المراجعة نهائياً؟');
        if (!confirmed) return;
        
        try {
            await this.db.collection('reviews').doc(reviewId).delete();
            showSuccessMessage('تم حذف المراجعة');
            await this.refreshCurrentView();
        } catch (error) {
            console.error('Error deleting review:', error);
            showErrorMessage('حدث خطأ أثناء حذف المراجعة');
        }
    }
    
    // Refresh current view
    async refreshCurrentView() {
        const statusFilter = document.getElementById('statusFilter')?.value || 'all';
        
        if (statusFilter === 'pending') {
            await this.loadPendingReviews();
        } else {
            await this.loadAllReviews();
        }
        
        await this.loadReviewStatistics();
    }
}

// Initialize review moderation system
const reviewModerationSystem = new ReviewModerationSystem();

// Export for global use
window.reviewModerationSystem = reviewModerationSystem;

// Helper functions for UI feedback
function showSuccessMessage(message) {
    if (window.showNotification) {
        window.showNotification(message, 'success');
    } else {
        alert(message);
    }
}

function showErrorMessage(message) {
    if (window.showNotification) {
        window.showNotification(message, 'error');
    } else {
        alert(message);
    }
}

function showWarningMessage(message) {
    if (window.showNotification) {
        window.showNotification(message, 'warning');
    } else {
        alert(message);
    }
}