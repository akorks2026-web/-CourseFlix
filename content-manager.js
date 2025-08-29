// Content Management System for Admin Panel
class ContentManager {
    constructor() {
        this.db = null;
        this.pages = [
            { id: 'homepage', name: 'الصفحة الرئيسية', type: 'dynamic' },
            { id: 'about', name: 'عن الموقع', type: 'static' },
            { id: 'privacy', name: 'سياسة الخصوصية', type: 'static' },
            { id: 'terms', name: 'شروط الاستخدام', type: 'static' },
            { id: 'contact', name: 'اتصل بنا', type: 'static' },
            { id: 'faq', name: 'الأسئلة الشائعة', type: 'dynamic' }
        ];
        this.init();
    }
    
    init() {
        if (typeof firebase !== 'undefined') {
            this.db = firebase.firestore();
        } else {
            setTimeout(() => this.init(), 500);
        }
    }
    
    // Create content management interface
    createContentManager() {
        const container = document.createElement('div');
        container.className = 'content-manager';
        container.style.cssText = `
            background: rgba(255, 255, 255, 0.05);
            border-radius: 15px;
            padding: 2rem;
            margin: 2rem 0;
            border: 1px solid rgba(255, 255, 255, 0.1);
        `;
        
        container.innerHTML = `
            <div class="content-header" style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 2rem;">
                <h3 style="color: #007BFF; margin: 0;">📝 إدارة المحتوى</h3>
                <button id="addPageBtn" class="btn" style="
                    background: #007BFF;
                    color: white;
                    border: none;
                    padding: 8px 16px;
                    border-radius: 20px;
                    cursor: pointer;
                    font-size: 0.9rem;
                ">إضافة صفحة</button>
            </div>
            
            <div class="pages-grid" style="display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 1rem;">
                ${this.pages.map(page => `
                    <div class="page-card" style="
                        background: rgba(255, 255, 255, 0.05);
                        border: 1px solid rgba(255, 255, 255, 0.1);
                        border-radius: 10px;
                        padding: 1.5rem;
                        transition: all 0.3s ease;
                    ">
                        <h4 style="color: #ffffff; margin: 0 0 1rem 0;">${page.name}</h4>
                        <p style="color: #b0b0b0; font-size: 0.9rem; margin-bottom: 1rem;">
                            ${this.getPageDescription(page.id)}
                        </p>
                        <div style="display: flex; gap: 0.5rem;">
                            <button onclick="contentManager.editPage('${page.id}')" style="
                                background: #007BFF;
                                color: white;
                                border: none;
                                padding: 6px 12px;
                                border-radius: 15px;
                                cursor: pointer;
                                font-size: 0.8rem;
                            ">تحرير</button>
                            <button onclick="contentManager.previewPage('${page.id}')" style="
                                background: #17A2B8;
                                color: white;
                                border: none;
                                padding: 6px 12px;
                                border-radius: 15px;
                                cursor: pointer;
                                font-size: 0.8rem;
                            ">معاينة</button>
                        </div>
                    </div>
                `).join('')}
            </div>
        `;
        
        this.setupContentManagerEvents(container);
        return container;
    }
    
    getPageDescription(pageId) {
        const descriptions = {
            homepage: 'محتوى الصفحة الرئيسية والنصوص الترحيبية',
            about: 'معلومات عن الموقع ورؤيته',
            privacy: 'سياسة الخصوصية وحماية البيانات',
            terms: 'شروط وأحكام استخدام الموقع',
            contact: 'معلومات التواصل',
            faq: 'الأسئلة الشائعة وإجاباتها'
        };
        return descriptions[pageId] || 'وصف غير متاح';
    }
    
    setupContentManagerEvents(container) {
        container.querySelector('#addPageBtn').addEventListener('click', () => {
            alert('إضافة صفحة جديدة - هذه الميزة ستتم إضافتها قريباً');
        });
    }
    
    async editPage(pageId) {
        try {
            const pageDoc = await this.db.collection('pages').doc(pageId).get();
            const pageData = pageDoc.exists ? pageDoc.data() : {
                title: '',
                content: '',
                lastModified: new Date(),
                published: true
            };
            
            this.showPageEditor(pageId, pageData);
        } catch (error) {
            console.error('Error loading page:', error);
            alert('حدث خطأ أثناء تحميل الصفحة');
        }
    }
    
    showPageEditor(pageId, pageData) {
        const modal = document.createElement('div');
        modal.className = 'modal';
        modal.style.cssText = `
            display: block;
            position: fixed;
            z-index: 2000;
            left: 0;
            top: 0;
            width: 100%;
            height: 100%;
            background-color: rgba(0, 0, 0, 0.8);
            backdrop-filter: blur(10px);
        `;
        
        const pageName = this.pages.find(p => p.id === pageId)?.name || pageId;
        
        modal.innerHTML = `
            <div class="modal-content" style="
                background: linear-gradient(135deg, #1a1a2e, #16213e);
                margin: 5% auto;
                padding: 2rem;
                border: 1px solid rgba(255, 255, 255, 0.2);
                border-radius: 20px;
                width: 90%;
                max-width: 800px;
                max-height: 80vh;
                overflow-y: auto;
                color: white;
            ">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 2rem;">
                    <h3 style="margin: 0; color: #007BFF;">✏️ تحرير: ${pageName}</h3>
                    <span class="close" style="color: #888; font-size: 2rem; cursor: pointer;">&times;</span>
                </div>
                
                <div style="margin-bottom: 1.5rem;">
                    <label style="display: block; margin-bottom: 0.5rem; font-weight: 600;">عنوان الصفحة:</label>
                    <input type="text" id="pageTitle" value="${pageData.title || ''}" style="
                        width: 100%;
                        padding: 12px;
                        border: 1px solid rgba(255, 255, 255, 0.3);
                        border-radius: 8px;
                        background: rgba(255, 255, 255, 0.1);
                        color: white;
                        font-family: inherit;
                    ">
                </div>
                
                <div style="margin-bottom: 1.5rem;">
                    <label style="display: block; margin-bottom: 0.5rem; font-weight: 600;">محتوى الصفحة:</label>
                    <textarea id="pageContent" style="
                        width: 100%;
                        height: 300px;
                        padding: 12px;
                        border: 1px solid rgba(255, 255, 255, 0.3);
                        border-radius: 8px;
                        background: rgba(255, 255, 255, 0.1);
                        color: white;
                        font-family: monospace;
                        resize: vertical;
                    " placeholder="أدخل محتوى الصفحة هنا...">${pageData.content || ''}</textarea>
                </div>
                
                <div style="display: flex; gap: 1rem; justify-content: center;">
                    <button id="saveBtn" style="
                        background: #28a745;
                        color: white;
                        border: none;
                        padding: 12px 24px;
                        border-radius: 50px;
                        cursor: pointer;
                        font-weight: 600;
                    ">حفظ</button>
                    <button class="close" style="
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
        
        // Setup events
        modal.querySelectorAll('.close').forEach(btn => {
            btn.addEventListener('click', () => modal.remove());
        });
        
        modal.querySelector('#saveBtn').addEventListener('click', async () => {
            const title = modal.querySelector('#pageTitle').value;
            const content = modal.querySelector('#pageContent').value;
            
            try {
                await this.savePage(pageId, {
                    title: title.trim(),
                    content: content.trim(),
                    lastModified: firebase.firestore.FieldValue.serverTimestamp()
                });
                
                alert('تم حفظ الصفحة بنجاح!');
                modal.remove();
            } catch (error) {
                alert('حدث خطأ أثناء حفظ الصفحة');
            }
        });
        
        document.body.appendChild(modal);
    }
    
    async savePage(pageId, pageData) {
        await this.db.collection('pages').doc(pageId).set(pageData);
    }
    
    async previewPage(pageId) {
        try {
            const pageDoc = await this.db.collection('pages').doc(pageId).get();
            if (pageDoc.exists) {
                const pageData = pageDoc.data();
                const previewWindow = window.open('', '_blank', 'width=800,height=600');
                previewWindow.document.write(`
                    <html dir="rtl">
                    <head><title>${pageData.title}</title></head>
                    <body style="font-family: Arial; padding: 2rem; line-height: 1.6;">
                        <h1>${pageData.title}</h1>
                        <div>${pageData.content.replace(/\n/g, '<br>')}</div>
                    </body>
                    </html>
                `);
            }
        } catch (error) {
            alert('حدث خطأ أثناء المعاينة');
        }
    }
}

const contentManager = new ContentManager();
window.contentManager = contentManager;