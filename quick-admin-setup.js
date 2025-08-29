// Quick Admin Setup - حل سريع لمشكلة صلاحيات المدير
console.log('🔧 Quick Admin Setup Loaded');

// وظيفة الإعداد السريع
async function quickAdminSetup() {
    try {
        console.log('بدء الإعداد السريع...');
        
        // التحقق من Firebase
        if (typeof firebase === 'undefined') {
            alert('❌ Firebase غير محمل. أعد تحميل الصفحة.');
            return;
        }
        
        // التحقق من المستخدم
        const user = firebase.auth().currentUser;
        if (!user) {
            alert('❌ يجب تسجيل الدخول أولاً!');
            return;
        }
        
        console.log('المستخدم الحالي:', user.email, user.uid);
        
        // إعداد الصلاحيات مباشرة
        const userData = {
            email: user.email,
            role: 'admin',
            permissions: ['admin'],
            isActive: true,
            setupDate: new Date().toISOString(),
            uid: user.uid
        };
        
        // محاولة الكتابة في Firestore
        await firebase.firestore().collection('users').doc(user.uid).set(userData);
        
        console.log('✅ تم إنشاء مستند المدير بنجاح!');
        
        // إضافة إعدادات إضافية
        await firebase.firestore().collection('admin-settings').doc('main').set({
            adminUID: user.uid,
            adminEmail: user.email,
            setupTime: new Date().toISOString()
        });
        
        alert('🎉 تم إعداد صلاحيات المدير بنجاح!\n\nسيتم إعادة تحميل الصفحة...');
        
        setTimeout(() => {
            window.location.reload();
        }, 2000);
        
    } catch (error) {
        console.error('❌ خطأ في الإعداد:', error);
        alert('❌ فشل الإعداد: ' + error.message + '\n\nالكود: ' + error.code);
    }
}

// إضافة زر الإعداد السريع
function addQuickSetupButton() {
    // إزالة الزر إذا كان موجوداً
    const existingBtn = document.getElementById('quickSetupBtn');
    if (existingBtn) {
        existingBtn.remove();
    }
    
    const btn = document.createElement('button');
    btn.id = 'quickSetupBtn';
    btn.innerHTML = '🚀 إعداد سريع للمدير';
    btn.style.cssText = `
        position: fixed;
        top: 10px;
        left: 10px;
        background: #ff4444;
        color: white;
        border: none;
        padding: 15px 25px;
        border-radius: 8px;
        cursor: pointer;
        z-index: 99999;
        font-size: 16px;
        font-weight: bold;
        box-shadow: 0 4px 8px rgba(0,0,0,0.3);
        animation: pulse 2s infinite;
    `;
    
    // إضافة CSS للرسوم المتحركة
    if (!document.getElementById('quickSetupCSS')) {
        const style = document.createElement('style');
        style.id = 'quickSetupCSS';
        style.textContent = `
            @keyframes pulse {
                0% { transform: scale(1); }
                50% { transform: scale(1.05); }
                100% { transform: scale(1); }
            }
        `;
        document.head.appendChild(style);
    }
    
    btn.onclick = quickAdminSetup;
    document.body.appendChild(btn);
    
    // إزالة الزر تلقائياً بعد 60 ثانية
    setTimeout(() => {
        if (btn.parentNode) {
            btn.parentNode.removeChild(btn);
        }
    }, 60000);
}

// التحقق من الصفحة وإضافة الزر
if (window.location.href.includes('admin')) {
    // انتظار تحميل الصفحة
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', addQuickSetupButton);
    } else {
        addQuickSetupButton();
    }
}

// إتاحة الوظيفة عالمياً
window.quickAdminSetup = quickAdminSetup;
window.addQuickSetupButton = addQuickSetupButton;

console.log('✅ Quick Admin Setup Ready!');