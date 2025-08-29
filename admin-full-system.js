// نظام إدارة كامل ووظيفي - مختصر ومكثف
class AdminSystem {
    constructor() {
        this.auth = firebase.auth();
        this.db = firebase.firestore();
        this.currentUser = null;
        this.init();
    }

    init() {
        this.auth.onAuthStateChanged(async (user) => {
            if (user) {
                this.currentUser = user;
                const isAdmin = await this.checkAdmin(user.uid);
                if (isAdmin) {
                    this.showAdmin();
                    this.setupAdmin();
                } else {
                    alert('ليس لديك صلاحيات!');
                    this.auth.signOut();
                }
            } else {
                this.showLogin();
            }
        });
        this.setupEvents();
    }

    async checkAdmin(uid) {
        try {
            // محاولة فحص قاعدة البيانات
            const doc = await this.db.collection('users').doc(uid).get();
            if (doc.exists && doc.data().role === 'admin') {
                return true;
            }
            
            // فحص الإيميل المعتمد
            if (this.currentUser?.email === 'akorbs.b@gmail.com') {
                // إنشاء مستند المدير تلقائياً
                try {
                    await this.db.collection('users').doc(uid).set({
                        email: this.currentUser.email,
                        role: 'admin',
                        permissions: ['admin'],
                        isActive: true,
                        createdAt: firebase.firestore.FieldValue.serverTimestamp()
                    }, { merge: true });
                } catch (createError) {
                    console.warn('خطأ في إنشاء مستند المدير:', createError);
                }
                return true;
            }
            
            return false;
        } catch (error) {
            console.warn('خطأ في فحص صلاحيات المدير:', error);
            // في حالة الخطأ، السماح للإيميل المعتمد
            return this.currentUser?.email === 'akorbs.b@gmail.com';
        }
    }

    setupEvents() {
        // تسجيل الدخول
        const loginForm = document.getElementById('loginForm');
        if (loginForm) {
            loginForm.onsubmit = async (e) => {
                e.preventDefault();
                const email = document.getElementById('adminUsername').value;
                const password = document.getElementById('adminPassword').value;
                try {
                    await this.auth.signInWithEmailAndPassword(email, password);
                } catch (error) {
                    alert('خطأ: ' + error.message);
                }
            };
        }

        // معالج النماذج العام
        document.addEventListener('submit', (e) => {
            if (e.target.id === 'addCourseForm') {
                e.preventDefault();
                this.saveCourse(e.target);
            } else if (e.target.id === 'addCategoryForm') {
                e.preventDefault();
                this.saveCategory(e.target);
            } else if (e.target.id === 'addTestimonialForm') {
                e.preventDefault();
                this.saveTestimonial(e.target);
            }
        });
    }

    // === إدارة الكورسات ===
    async saveCourse(form) {
        const data = new FormData(form);
        const course = {
            name: data.get('courseName'),
            category: data.get('courseCategory'),
            description: data.get('courseDescription'),
            duration: parseInt(data.get('courseDuration')) || 0,
            students: parseInt(data.get('courseStudents')) || 0,
            icon: data.get('courseIcon'),
            imageLink: data.get('courseImageLink'),
            downloadLink: data.get('courseDownloadLink'),
            cpaLink: data.get('courseCpaLink'),
            status: 'active',
            featured: false,
            createdAt: firebase.firestore.FieldValue.serverTimestamp()
        };

        try {
            // التحقق من المصادقة
            if (!this.currentUser) {
                alert('يجب تسجيل الدخول أولاً');
                return;
            }

            if (form.dataset.mode === 'edit') {
                await this.db.collection('courses').doc(form.dataset.courseId).update(course);
                alert('تم تحديث الكورس بنجاح!');
            } else {
                await this.db.collection('courses').add(course);
                alert('تم إضافة الكورس بنجاح!');
            }
            
            this.closeModal('addCourseModal');
            this.loadCourses();
            form.reset();
            
            // إزالة بيانات التعديل
            delete form.dataset.mode;
            delete form.dataset.courseId;
            
        } catch (error) {
            console.error('خطأ في حفظ الكورس:', error);
            alert('خطأ في الحفظ: ' + (error.message || error));
            
            // تحقق من حالة المصادقة
            if (error.code === 'permission-denied') {
                alert('خطأ في الصلاحيات. سيتم إعادة تحميل الصفحة...');
                setTimeout(() => window.location.reload(), 2000);
            }
        }
    }

    async loadCourses() {
        const tbody = document.querySelector('#coursesTable tbody');
        if (!tbody) return;

        try {
            const snapshot = await this.db.collection('courses').get();
            tbody.innerHTML = '';
            
            snapshot.forEach(doc => {
                const course = doc.data();
                tbody.innerHTML += `
                    <tr>
                        <td><i class="${course.icon || 'fas fa-book'}"></i></td>
                        <td>${course.name}</td>
                        <td>${course.category}</td>
                        <td>${course.duration} ساعة</td>
                        <td>${course.students || 0}</td>
                        <td>
                            <span class="status-badge">${course.status}</span>
                            <label><input type="checkbox" ${course.featured ? 'checked' : ''} 
                                onchange="adminSystem.toggleFeatured('${doc.id}', this.checked)"> مميز</label>
                        </td>
                        <td>
                            <button class="btn btn-small btn-primary" onclick="adminSystem.editCourse('${doc.id}')">تعديل</button>
                            <button class="btn btn-small btn-danger" onclick="adminSystem.deleteCourse('${doc.id}')">حذف</button>
                        </td>
                    </tr>
                `;
            });
        } catch (error) {
            alert('خطأ في التحميل: ' + error.message);
        }
    }

    async editCourse(id) {
        try {
            const doc = await this.db.collection('courses').doc(id).get();
            const course = doc.data();
            
            // Use name attributes to set form values
            const form = document.getElementById('addCourseForm');
            form.querySelector('[name="courseName"]').value = course.name || '';
            form.querySelector('[name="courseCategory"]').value = course.category || '';
            form.querySelector('[name="courseDescription"]').value = course.description || '';
            form.querySelector('[name="courseDuration"]').value = course.duration || '';
            form.querySelector('[name="courseStudents"]').value = course.students || '';
            form.querySelector('[name="courseIcon"]').value = course.icon || '';
            form.querySelector('[name="courseImageLink"]').value = course.imageLink || '';
            form.querySelector('[name="courseDownloadLink"]').value = course.downloadLink || '';

            form.dataset.mode = 'edit';
            form.dataset.courseId = id;
            
            this.openModal('addCourseModal');
        } catch (error) {
            alert('خطأ: ' + error.message);
        }
    }

    async deleteCourse(id) {
        if (confirm('حذف الكورس؟')) {
            try {
                await this.db.collection('courses').doc(id).delete();
                alert('تم الحذف!');
                this.loadCourses();
            } catch (error) {
                alert('خطأ: ' + error.message);
            }
        }
    }

    async toggleFeatured(id, featured) {
        try {
            await this.db.collection('courses').doc(id).update({ featured });
            alert(featured ? 'أضيف للمميزة' : 'أزيل من المميزة');
        } catch (error) {
            alert('خطأ: ' + error.message);
        }
    }

    // === إدارة الفئات ===
    async saveCategory(form) {
        const data = new FormData(form);
        const category = {
            name: data.get('categoryName'),
            nameEn: data.get('categoryNameEn'),
            description: data.get('categoryDescription'),
            icon: data.get('categoryIcon'),
            color: data.get('categoryColor'),
            status: 'active',
            createdAt: firebase.firestore.FieldValue.serverTimestamp()
        };

        try {
            await this.db.collection('categories').add(category);
            alert('تم إضافة الفئة!');
            this.closeModal('addCategoryModal');
            this.loadCategories();
            form.reset();
        } catch (error) {
            alert('خطأ: ' + error.message);
        }
    }

    async loadCategories() {
        const grid = document.getElementById('categoriesGrid');
        if (!grid) return;

        try {
            const snapshot = await this.db.collection('categories').get();
            grid.innerHTML = '';
            
            if (snapshot.empty) {
                grid.innerHTML = '<p style="text-align: center; color: #666;">لا توجد فئات</p>';
                return;
            }
            
            snapshot.forEach(doc => {
                const cat = doc.data();
                const card = document.createElement('div');
                card.className = 'category-card';
                card.style.cssText = `
                    background: rgba(255, 255, 255, 0.05);
                    border: 1px solid rgba(255, 255, 255, 0.1);
                    border-radius: 12px;
                    padding: 1.5rem;
                    margin-bottom: 1rem;
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                `;
                card.innerHTML = `
                    <div class="category-info">
                        <div style="display: flex; align-items: center; gap: 1rem; margin-bottom: 0.5rem;">
                            <i class="${cat.icon || 'fas fa-folder'}" style="font-size: 1.5rem; color: ${cat.color || '#007BFF'};"></i>
                            <h4 style="margin: 0; color: #ffffff;">${cat.name}</h4>
                        </div>
                        <p style="margin: 0; color: #b0b0b0; font-size: 0.9rem;">${cat.nameEn || ''} ${cat.description ? '• ' + cat.description : ''}</p>
                        <span class="status-badge" style="display: inline-block; margin-top: 0.5rem; padding: 4px 8px; background: #28a74520; color: #28a745; border-radius: 4px; font-size: 0.8rem;">${cat.status || 'active'}</span>
                    </div>
                    <div class="category-actions">
                        <button class="btn btn-small btn-danger" onclick="adminSystem.deleteCategory('${doc.id}')">حذف</button>
                    </div>
                `;
                grid.appendChild(card);
            });
        } catch (error) {
            alert('خطأ في التحميل: ' + error.message);
        }
    }

    async deleteCategory(id) {
        if (confirm('حذف الفئة؟')) {
            try {
                await this.db.collection('categories').doc(id).delete();
                alert('تم الحذف!');
                this.loadCategories();
            } catch (error) {
                alert('خطأ: ' + error.message);
            }
        }
    }

    // === إدارة الآراء ===
    async saveTestimonial(form) {
        const data = new FormData(form);
        const testimonial = {
            studentName: data.get('studentName'),
            rating: parseInt(data.get('rating')),
            text: data.get('testimonialText'),
            courseId: data.get('courseId'),
            createdAt: firebase.firestore.FieldValue.serverTimestamp()
        };

        try {
            await this.db.collection('testimonials').add(testimonial);
            alert('تم إضافة الرأي!');
            this.closeModal('addTestimonialModal');
            this.loadTestimonials();
            form.reset();
        } catch (error) {
            alert('خطأ: ' + error.message);
        }
    }

    async loadTestimonials() {
        const grid = document.getElementById('testimonialsGrid');
        if (!grid) return;

        try {
            const snapshot = await this.db.collection('testimonials').get();
            grid.innerHTML = '';
            
            snapshot.forEach(doc => {
                const test = doc.data();
                const card = document.createElement('div');
                card.className = 'testimonial-card';
                card.innerHTML = `
                    <div class="rating">${'★'.repeat(test.rating)}${'☆'.repeat(5-test.rating)}</div>
                    <p>"${test.text}"</p>
                    <strong>${test.studentName}</strong> - ${test.courseId}
                    <br><button class="btn btn-danger btn-small" onclick="adminSystem.deleteTestimonial('${doc.id}')">حذف</button>
                `;
                grid.appendChild(card);
            });
        } catch (error) {
            alert('خطأ: ' + error.message);
        }
    }

    async deleteTestimonial(id) {
        if (confirm('حذف الرأي؟')) {
            try {
                await this.db.collection('testimonials').doc(id).delete();
                alert('تم الحذف!');
                this.loadTestimonials();
            } catch (error) {
                alert('خطأ: ' + error.message);
            }
        }
    }

    // === وظائف الواجهة ===
    showLogin() {
        document.getElementById('loginPage').style.display = 'flex';
        document.getElementById('adminPanel').style.display = 'none';
    }

    showAdmin() {
        document.getElementById('loginPage').style.display = 'none';
        document.getElementById('adminPanel').style.display = 'block';
    }

    setupAdmin() {
        // التنقل
        document.querySelectorAll('.nav-item').forEach(item => {
            item.onclick = () => {
                const section = item.dataset.section;
                this.showSection(section);
                document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
                item.classList.add('active');
            };
        });

        // الأزرار
        window.openAddCourseModal = () => this.openModal('addCourseModal');
        window.openAddCategoryModal = () => this.openModal('addCategoryModal');
        window.openAddTestimonialModal = () => this.openModal('addTestimonialModal');
        window.openAddCpaModal = () => this.openCpaModal();
        window.openAddAdModal = () => this.openAdModal();
        window.saveAvatarSettings = () => this.saveAvatarSettings();
        window.saveAdPositionHandler = (btn, position) => this.saveAdPosition(btn, position);
        window.closeModal = (id) => this.closeModal(id);
        window.logout = () => this.auth.signOut();

        this.loadAll();
    }

    // === CPA Links Management ===
    openCpaModal() {
        const cpaUrl = prompt('أدخل رابط CPA:');
        if (cpaUrl) {
            this.saveCpaLink(cpaUrl);
        }
    }

    async saveCpaLink(url) {
        try {
            await this.db.collection('cpa-links').add({
                url: url,
                type: 'CPAGrip',
                status: 'active',
                createdAt: firebase.firestore.FieldValue.serverTimestamp()
            });
            alert('تم حفظ رابط CPA!');
        } catch (error) {
            alert('خطأ: ' + error.message);
        }
    }

    // === Ads Management ===
    openAdModal() {
        const adContent = prompt('أدخل محتوى الإعلان (HTML أو نص):');
        const adTitle = prompt('عنوان الإعلان:');
        if (adContent && adTitle) {
            this.saveAd(adTitle, adContent);
        }
    }

    async saveAd(title, content) {
        try {
            await this.db.collection('ads').add({
                title: title,
                content: content,
                status: 'active',
                createdAt: firebase.firestore.FieldValue.serverTimestamp()
            });
            alert('تم حفظ الإعلان!');
        } catch (error) {
            alert('خطأ: ' + error.message);
        }
    }

    async saveAdPosition(button, position) {
        const select = button.parentElement.querySelector('.ad-select');
        const adId = select.value;
        if (!adId) {
            alert('يجب اختيار إعلان أولاً');
            return;
        }

        try {
            await this.db.collection('ad-positions').doc(position).set({
                adId: adId,
                position: position,
                updatedAt: firebase.firestore.FieldValue.serverTimestamp()
            });
            alert('تم حفظ موضع الإعلان!');
        } catch (error) {
            alert('خطأ: ' + error.message);
        }
    }

    // === Avatar Management ===
    saveAvatarSettings() {
        const selectedAvatars = document.querySelectorAll('#selectedAvatarsList .selected-avatar');
        if (selectedAvatars.length !== 5) {
            alert('يجب اختيار 5 أيقونات بالضبط');
            return;
        }

        const avatarIcons = Array.from(selectedAvatars).map(avatar => 
            avatar.dataset.icon
        );

        this.db.collection('settings').doc('avatars').set({
            selectedAvatars: avatarIcons,
            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
        }).then(() => {
            alert('تم حفظ إعدادات الأيقونات!');
        }).catch(error => {
            alert('خطأ: ' + error.message);
        });
    }

    showSection(name) {
        document.querySelectorAll('.content-section').forEach(s => s.style.display = 'none');
        const section = document.getElementById(name);
        if (section) {
            section.style.display = 'block';
            if (name === 'courses') this.loadCourses();
            else if (name === 'categories') this.loadCategories();
            else if (name === 'testimonials') this.loadTestimonials();
            else if (name === 'reviews-moderation' && window.reviewModerationSystem) {
                window.reviewModerationSystem.initializeModerationInterface();
            }
        }
    }

    openModal(id) {
        const modal = document.getElementById(id);
        if (modal) {
            modal.style.display = 'block';
            
            // إعداد إغلاق النموذج
            const closeBtn = modal.querySelector('.close');
            if (closeBtn) closeBtn.onclick = () => this.closeModal(id);
            
            modal.onclick = (e) => {
                if (e.target === modal) this.closeModal(id);
            };
        }
    }

    closeModal(id) {
        const modal = document.getElementById(id);
        if (modal) {
            modal.style.display = 'none';
            const form = modal.querySelector('form');
            if (form) {
                form.reset();
                delete form.dataset.mode;
                delete form.dataset.courseId;
            }
        }
    }

    async loadAll() {
        this.loadCourses();
        this.loadCategories();
        this.loadTestimonials();
        
        // الإحصائيات
        try {
            const courses = await this.db.collection('courses').get();
            const totalEl = document.getElementById('totalCourses');
            if (totalEl) totalEl.textContent = courses.size;
        } catch {}
    }
}

// تشغيل النظام
let adminSystem;
document.addEventListener('DOMContentLoaded', () => {
    adminSystem = new AdminSystem();
    window.adminSystem = adminSystem;
});