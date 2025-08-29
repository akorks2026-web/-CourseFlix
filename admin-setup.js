// Admin Setup Script for CourseFlix AI
// Run this script once to set up admin permissions

const adminEmail = "akorbs.b@gmail.com"; // إيميل المدير

// إضافة هذا المستخدم كمدير في قاعدة البيانات
async function setupAdmin() {
    try {
        console.log('Setting up admin permissions...');
        
        // التحقق من تسجيل الدخول أولاً
        const currentUser = firebase.auth().currentUser;
        if (!currentUser) {
            alert('يجب تسجيل الدخول أولاً!');
            return;
        }
        
        if (currentUser.email !== adminEmail) {
            alert('هذا الإيميل غير مصرح له بصلاحيات المدير!');
            return;
        }
        
        // إنشاء أو تحديث مستند المستخدم بصلاحيات المدير
        await firebase.firestore().collection('users').doc(currentUser.uid).set({
            email: adminEmail,
            role: 'admin',
            permissions: ['admin', 'moderator', 'editor'],
            isActive: true,
            displayName: currentUser.displayName || 'المدير العام',
            createdAt: firebase.firestore.FieldValue.serverTimestamp(),
            lastLogin: firebase.firestore.FieldValue.serverTimestamp()
        }, { merge: true }); // استخدام merge لتحديث البيانات الموجودة
        
        console.log('✅ Admin permissions set successfully!');
        console.log('✅ Admin email:', adminEmail);
        console.log('✅ Admin UID:', currentUser.uid);
        
        // إضافة إعدادات المدير العامة
        await firebase.firestore().collection('admin-settings').doc('permissions').set({
            adminEmails: [adminEmail],
            adminUIDs: [currentUser.uid],
            allowedDomains: ['gmail.com'],
            lastUpdated: firebase.firestore.FieldValue.serverTimestamp(),
            setupBy: currentUser.uid
        }, { merge: true });
        
        console.log('✅ Admin settings configured!');
        
        // إضافة نظام إشعارات للمدير
        if (window.showNotification) {
            window.showNotification('تم إعداد صلاحيات المدير بنجاح! سيتم إعادة تحميل الصفحة...', 'success');
        } else {
            alert('تم إعداد صلاحيات المدير بنجاح! سيتم إعادة تحميل الصفحة...');
        }
        
        // إعادة تحميل الصفحة بعد 2 ثانية لتطبيق الصلاحيات الجديدة
        setTimeout(() => {
            window.location.reload();
        }, 2000);
        
    } catch (error) {
        console.error('❌ Error setting up admin:', error);
        
        let errorMessage = 'حدث خطأ في إعداد صلاحيات المدير: ';
        
        if (error.code === 'permission-denied') {
            errorMessage += 'ليس لديك الصلاحية للقيام بهذا الإجراء. يرجى التأكد من تسجيل الدخول بالإيميل الصحيح.';
        } else if (error.code === 'unauthenticated') {
            errorMessage += 'يجب تسجيل الدخول أولاً.';
        } else {
            errorMessage += error.message;
        }
        
        if (window.showNotification) {
            window.showNotification(errorMessage, 'error');
        } else {
            alert(errorMessage);
        }
    }
}

// تشغيل الإعداد عند تحميل الصفحة
document.addEventListener('DOMContentLoaded', function() {
    // فقط في حالة الحاجة للإعداد الأولي
    const setupButton = document.createElement('button');
    setupButton.textContent = 'إعداد صلاحيات المدير';
    setupButton.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: #dc3545;
        color: white;
        border: none;
        padding: 10px 20px;
        border-radius: 5px;
        cursor: pointer;
        z-index: 9999;
        font-family: Arial, sans-serif;
    `;
    setupButton.onclick = setupAdmin;
    
    // إضافة الزر مؤقتاً لإعداد المدير
    if (window.location.href.includes('admin.html')) {
        document.body.appendChild(setupButton);
        
        // إزالة الزر بعد 30 ثانية
        setTimeout(() => {
            if (setupButton.parentNode) {
                setupButton.parentNode.removeChild(setupButton);
            }
        }, 30000);
    }
});

// تصدير الدالة للاستخدام الخارجي
window.setupAdmin = setupAdmin;