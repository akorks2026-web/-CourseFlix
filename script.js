// Wait for DOM to be fully loaded
document.addEventListener('DOMContentLoaded', function() {
    // Initialize Firebase and load data
    initializeFirebaseData();
    
    // Check user authentication state
    checkUserAuthState();
    
    // Touch responsiveness improvements
    document.body.style.touchAction = 'manipulation';
    document.documentElement.style.overflowX = 'hidden';
    
    // Smooth scrolling for all internal links
    document.addEventListener('click', function(e) {
        if (e.target.tagName === 'A' && e.target.getAttribute('href') && e.target.getAttribute('href').startsWith('#')) {
            e.preventDefault();
            const targetId = e.target.getAttribute('href');
            const targetSection = document.querySelector(targetId);
            if (targetSection) {
                targetSection.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
            }
        }
    });
    
    // Disable text selection on UI elements
    const uiElements = document.querySelectorAll('.btn, .nav-links, .course-card, .step-card');
    uiElements.forEach(element => {
        element.style.userSelect = 'none';
        element.style.webkitUserSelect = 'none';
        element.style.webkitTapHighlightColor = 'transparent';
    });
    
    // Header scroll effect
    const header = document.querySelector('.header');
    let lastScrollTop = 0;

    window.addEventListener('scroll', function() {
        let scrollTop = window.pageYOffset || document.documentElement.scrollTop;
        
        if (scrollTop > 100) {
            header.style.background = 'rgba(10, 10, 10, 0.98)';
            header.style.boxShadow = '0 2px 20px rgba(0, 123, 255, 0.1)';
        } else {
            header.style.background = 'rgba(10, 10, 10, 0.95)';
            header.style.boxShadow = 'none';
        }
        
        lastScrollTop = scrollTop;
    });

    // Smooth scrolling for navigation links
    const navLinks = document.querySelectorAll('.nav-links a[href^="#"]');
    navLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            const targetId = this.getAttribute('href');
            const targetSection = document.querySelector(targetId);
            
            if (targetSection) {
                targetSection.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
            }
        });
    });

    // Course card interactions with CPA protection
    const courseCards = document.querySelectorAll('.course-card');
    const modal = document.getElementById('courseModal');
    const modalTitle = document.getElementById('modalTitle');
    const closeModal = document.querySelector('.close');

    // CPA Protection System
    let cpaAttempts = {}; // Track attempts per course
    let cpaCompleted = {}; // Track completed CPAs
    
    // Load completed CPAs from localStorage
    const savedCompletions = localStorage.getItem('cpaCompletions');
    if (savedCompletions) {
        cpaCompleted = JSON.parse(savedCompletions);
    }

// Initialize Firebase data loading
function initializeFirebaseData() {
    // Check if Firebase is available
    if (typeof firebase === 'undefined' || typeof db === 'undefined') {
        console.warn('Firebase not available, using fallback data');
        loadFallbackData();
        return;
    }

    // Load featured courses from Firestore
    loadFeaturedCourses();
    // Load testimonials
    loadTestimonials();
}

// Load featured courses from Firestore
function loadFeaturedCourses() {
    const featuredCoursesGrid = document.getElementById('featuredCoursesGrid');
    if (!featuredCoursesGrid) return;

    // Query for featured courses (limit to 4)
    db.collection('courses')
        .where('featured', '==', true)
        .limit(4)
        .get()
        .then(snapshot => {
            featuredCoursesGrid.innerHTML = '';
            
            if (snapshot.empty) {
                // If no featured courses, show message
                featuredCoursesGrid.innerHTML = `
                    <div style="grid-column: 1 / -1; text-align: center; padding: 2rem;">
                        <p style="color: #666; font-size: 1.1rem;">No featured courses available yet. Check back soon!</p>
                    </div>
                `;
                return;
            }

            const courses = [];
            snapshot.forEach(doc => {
                const course = { id: doc.id, ...doc.data() };
                courses.push(course);
            });

            // Display the courses
            courses.forEach(course => {
                const courseCard = createCourseCard(course);
                featuredCoursesGrid.appendChild(courseCard);
            });

            // Reinitialize course interactions
            initializeCourseInteractions();
        })
        .catch(error => {
            console.error('Error loading featured courses:', error);
            featuredCoursesGrid.innerHTML = `
                <div style="grid-column: 1 / -1; text-align: center; padding: 2rem;">
                    <p style="color: #e74c3c;">Error loading courses. Please try again later.</p>
                </div>
            `;
        });
}

// Load testimonials from Firestore (approved only)
function loadTestimonials() {
    const testimonialsGrid = document.getElementById('testimonialsGrid');
    if (!testimonialsGrid) return;

    // Show loading state first
    testimonialsGrid.innerHTML = `
        <div style="grid-column: 1 / -1; text-align: center; padding: 2rem;">
            <p style="color: #666;">Loading testimonials...</p>
        </div>
    `;

    // Check if Firebase is available
    if (typeof firebase === 'undefined' || typeof db === 'undefined') {
        loadFallbackTestimonials();
        return;
    }

    // Load approved reviews from the rating system
    db.collection('reviews')
        .where('approved', '==', true)
        .where('reviewText', '!=', '') // Only reviews with text content
        .orderBy('reviewText') // Required for inequality filter
        .orderBy('timestamp', 'desc')
        .limit(6)
        .get()
        .then(snapshot => {
            testimonialsGrid.innerHTML = '';
            
            if (snapshot.empty) {
                // Load fallback testimonials if none exist
                loadFallbackTestimonials();
                return;
            }

            snapshot.forEach(doc => {
                const review = doc.data();
                // Create testimonial card from review data
                const testimonialData = {
                    studentName: review.userName, // عرض اسم المستخدم فقط
                    rating: review.rating,
                    text: review.reviewText,
                    courseId: review.courseId,
                    timestamp: review.timestamp
                };
                const testimonialCard = createTestimonialCard(testimonialData);
                testimonialsGrid.appendChild(testimonialCard);
            });
        })
        .catch(error => {
            console.error('Error loading real testimonials:', error);
            loadFallbackTestimonials();
        });
}

// Load fallback testimonials in English
function loadFallbackTestimonials() {
    const testimonialsGrid = document.getElementById('testimonialsGrid');
    if (!testimonialsGrid) return;

    const fallbackTestimonials = [
        {
            studentName: "Sarah Johnson",
            rating: 5,
            text: "Amazing platform! The AI courses are incredibly detailed and practical. I landed my dream job thanks to CourseFlix AI!",
            courseId: "AI Marketing"
        },
        {
            studentName: "Michael Chen",
            rating: 5,
            text: "The quality of content here rivals expensive bootcamps. Everything is free and the instructors are world-class.",
            courseId: "Web Development"
        },
        {
            studentName: "Emily Rodriguez",
            rating: 5,
            text: "I've tried many learning platforms, but CourseFlix AI stands out. The courses are up-to-date and incredibly valuable.",
            courseId: "Digital Marketing"
        },
        {
            studentName: "David Thompson",
            rating: 5,
            text: "As a freelancer, these courses helped me expand my skillset dramatically. The PDF resources are treasure troves!",
            courseId: "Content Creation"
        },
        {
            studentName: "Lisa Wang",
            rating: 5,
            text: "The entrepreneurship course changed my mindset completely. Now I'm running my own successful startup!",
            courseId: "Entrepreneurship"
        },
        {
            studentName: "Alex Kumar",
            rating: 5,
            text: "Top-notch education for free? This platform is a game-changer. Highly recommend to anyone looking to upskill.",
            courseId: "Data Science"
        }
    ];

    testimonialsGrid.innerHTML = '';
    fallbackTestimonials.forEach(testimonial => {
        const testimonialCard = createTestimonialCard(testimonial);
        testimonialsGrid.appendChild(testimonialCard);
    });
}

// Create course card element
function createCourseCard(course) {
    const courseCard = document.createElement('div');
    courseCard.className = 'course-card';
    courseCard.setAttribute('data-course', course.id);
    
    // Create book-style course card with PDF emphasis
    courseCard.innerHTML = `
        <div class="course-image">
            <i class="${course.icon || 'fas fa-file-pdf'}" style="font-size: 3.5rem; color: #007BFF;"></i>
            <span class="course-tag featured">PDF Course</span>
        </div>
        <div class="course-content">
            <h3>${course.name}</h3>
            <p>${course.description || 'Premium PDF course content with comprehensive materials and practical examples'}</p>
            <div class="course-meta">
                <span class="duration">
                    <i class="fas fa-clock"></i> 
                    ${course.duration || 0} hours
                </span>
                <span class="students">
                    <i class="fas fa-users"></i> 
                    ${formatStudentCount(course.students || 0)} students
                </span>
            </div>
            <div class="course-format" style="margin-top: 0.5rem; padding-top: 0.5rem; border-top: 1px solid rgba(255,255,255,0.1);">
                <span style="color: #007BFF; font-size: 0.9rem; font-weight: 600;">
                    <i class="fas fa-file-pdf"></i> 
                    Downloadable PDF Format
                </span>
            </div>
        </div>
    `;
    
    return courseCard;
}

// Format student count for display
function formatStudentCount(count) {
    if (count >= 1000) {
        return (count / 1000).toFixed(1) + 'k';
    }
    return count.toString();
}

// Create testimonial card element
function createTestimonialCard(testimonial) {
    const testimonialCard = document.createElement('div');
    testimonialCard.className = 'testimonial-card';
    
    const rating = testimonial.rating || 5;
    const stars = '★'.repeat(rating) + '☆'.repeat(5 - rating);
    
    testimonialCard.innerHTML = `
        <div class="testimonial-content">
            <div class="rating" style="color: #fbbf24; margin-bottom: 1rem;">${stars}</div>
            <p>"${testimonial.text}"</p>
            <div class="testimonial-author">
                <strong>${testimonial.studentName}</strong>
                <span style="color: #666; font-size: 0.9rem;">${testimonial.courseId || 'Student'}</span>
            </div>
        </div>
    `;
    
    return testimonialCard;
}

// Fallback data for when Firebase is not available
function loadFallbackData() {
    const featuredCoursesGrid = document.getElementById('featuredCoursesGrid');
    if (!featuredCoursesGrid) return;

    const fallbackCourses = [
        {
            id: 'chatgpt-marketing',
            name: 'The Complete ChatGPT Marketing Mastery',
            description: 'Master AI-powered marketing strategies and boost your business with ChatGPT automation techniques.',
            icon: 'fas fa-robot',
            duration: 8,
            students: 1250
        },
        {
            id: 'ai-content-creation',
            name: 'AI Content Creation Bootcamp',
            description: 'Create stunning content using AI tools and become a content creation powerhouse in any niche.',
            icon: 'fas fa-magic',
            duration: 6,
            students: 980
        },
        {
            id: 'full-stack-development',
            name: 'Full-Stack Web Development 2024',
            description: 'Build modern web applications from scratch using the latest technologies and best practices.',
            icon: 'fas fa-code',
            duration: 12,
            students: 2100
        },
        {
            id: 'digital-marketing',
            name: 'Complete Digital Marketing Strategy',
            description: 'Master SEO, social media, email marketing, and PPC to dominate the digital landscape.',
            icon: 'fas fa-bullhorn',
            duration: 10,
            students: 1580
        }
    ];

    featuredCoursesGrid.innerHTML = '';
    fallbackCourses.forEach(course => {
        const courseCard = createCourseCard(course);
        featuredCoursesGrid.appendChild(courseCard);
    });

    // Initialize course interactions
    initializeCourseInteractions();
}

    // Initialize course interactions (will be called after courses are loaded)
    function initializeCourseInteractions() {
        const courseCards = document.querySelectorAll('.course-card');
        const modal = document.getElementById('courseModal');
        const modalTitle = document.getElementById('modalTitle');
        const closeModal = document.querySelector('.close');

        // CPA Protection System
        let cpaAttempts = {}; // Track attempts per course
        let cpaCompleted = {}; // Track completed CPAs
        
        // Load completed CPAs from localStorage
        const savedCompletions = localStorage.getItem('cpaCompletions');
        if (savedCompletions) {
            cpaCompleted = JSON.parse(savedCompletions);
        }

        // Add click event to course cards with CPA protection
        courseCards.forEach(card => {
            card.addEventListener('click', function() {
                const courseId = this.getAttribute('data-course');
                const courseName = this.querySelector('h3').textContent;
                
                if (courseName) {
                    // Check if CPA already completed for this course
                    if (cpaCompleted[courseId]) {
                        // Redirect to actual course content (you can customize this)
                        showCourseContent({ id: courseId, title: courseName });
                        return;
                    }
                    
                    // Track attempts
                    if (!cpaAttempts[courseId]) {
                        cpaAttempts[courseId] = 0;
                    }
                    cpaAttempts[courseId]++;
                    
                    // Show CPA modal
                    if (modal && modalTitle) {
                        modalTitle.textContent = courseName;
                        updateCpaModal(courseId, cpaAttempts[courseId]);
                        modal.style.display = 'block';
                        document.body.style.overflow = 'hidden';
                        
                        // Anti-bypass measures
                        preventBypass();
                    }
                    
                    // Add pulse effect to the card
                    this.style.transform = 'scale(0.98)';
                    setTimeout(() => {
                        this.style.transform = '';
                    }, 150);
                }
            });

            // Add hover sound effect (visual feedback)
            card.addEventListener('mouseenter', function() {
                this.style.transform = 'translateY(-8px) scale(1.02)';
            });

            card.addEventListener('mouseleave', function() {
                this.style.transform = '';
            });
        });

        // Close modal functionality
        function closeModalFunction() {
            if (modal) {
                modal.style.display = 'none';
                document.body.style.overflow = 'auto';
            }
        }

        if (closeModal) {
            closeModal.addEventListener('click', closeModalFunction);
        }

        // Close modal when clicking outside
        window.addEventListener('click', function(event) {
            if (event.target === modal) {
                closeModalFunction();
            }
        });

        // Close modal with Escape key
        document.addEventListener('keydown', function(event) {
            if (event.key === 'Escape' && modal && modal.style.display === 'block') {
                closeModalFunction();
            }
        });
    }

    // CTA buttons functionality
    const ctaButtons = document.querySelectorAll('.btn-hero, .btn-primary');
    ctaButtons.forEach(button => {
        button.addEventListener('click', function(e) {
            // If it's a "Browse Courses" or "Explore All Courses" button, redirect to courses.html
            if (this.textContent.includes('Browse Courses') || 
                this.textContent.includes('Explore All Courses') ||
                this.getAttribute('href') === 'courses.html') {
                // Allow default link behavior
                return;
            }
            
            // For other internal links that start with #
            const href = this.getAttribute('href');
            if (href && href.startsWith('#')) {
                e.preventDefault();
                const targetSection = document.querySelector(href);
                if (targetSection) {
                    targetSection.scrollIntoView({
                        behavior: 'smooth',
                        block: 'start'
                    });
                }
            }
            
            // Add click effect
            this.style.transform = 'scale(0.95)';
            setTimeout(() => {
                this.style.transform = '';
            }, 150);
        });
    });

    // Intersection Observer for animations
    const observerOptions = {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
    };

    const observer = new IntersectionObserver(function(entries) {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.style.opacity = '1';
                entry.target.style.transform = 'translateY(0)';
            }
        });
    }, observerOptions);

    // Animate elements on scroll
    const animateElements = document.querySelectorAll('.course-card, .step-card, .section-title');
    animateElements.forEach(element => {
        element.style.opacity = '0';
        element.style.transform = 'translateY(30px)';
        element.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
        observer.observe(element);
    });

    // Parallax effect for hero section
    window.addEventListener('scroll', function() {
        const scrolled = window.pageYOffset;
        const heroVisual = document.querySelector('.hero-visual');
        const floatingCards = document.querySelectorAll('.floating-card');
        
        if (heroVisual) {
            floatingCards.forEach((card, index) => {
                const speed = 0.5 + (index * 0.1);
                card.style.transform = `translateY(${scrolled * speed}px)`;
            });
        }
    });

    // Add loading animation
    window.addEventListener('load', function() {
        const hero = document.querySelector('.hero');
        hero.style.opacity = '0';
        hero.style.transform = 'translateY(50px)';
        hero.style.transition = 'opacity 1s ease, transform 1s ease';
        
        setTimeout(() => {
            hero.style.opacity = '1';
            hero.style.transform = 'translateY(0)';
        }, 100);
    });

    // Dynamic typing effect for hero title (optional enhancement)
    const heroTitle = document.querySelector('.hero-title');
    if (heroTitle) {
        const originalText = heroTitle.innerHTML;
        heroTitle.innerHTML = '';
        
        let i = 0;
        function typeWriter() {
            if (i < originalText.length) {
                heroTitle.innerHTML = originalText.slice(0, i + 1);
                i++;
                setTimeout(typeWriter, 50);
            }
        }
        
        // Start typing effect after page load
        setTimeout(typeWriter, 1000);
    }

    // Add ripple effect to buttons
    function createRipple(event) {
        const button = event.currentTarget;
        const circle = document.createElement('span');
        const diameter = Math.max(button.clientWidth, button.clientHeight);
        const radius = diameter / 2;

        circle.style.width = circle.style.height = `${diameter}px`;
        circle.style.left = `${event.clientX - button.offsetLeft - radius}px`;
        circle.style.top = `${event.clientY - button.offsetTop - radius}px`;
        circle.classList.add('ripple');

        const ripple = button.getElementsByClassName('ripple')[0];
        if (ripple) {
            ripple.remove();
        }

        button.appendChild(circle);
    }

    // Add ripple CSS
    const rippleStyle = document.createElement('style');
    rippleStyle.textContent = `
        .btn {
            position: relative;
            overflow: hidden;
        }
        .ripple {
            position: absolute;
            border-radius: 50%;
            background-color: rgba(255, 255, 255, 0.3);
            transform: scale(0);
            animation: ripple-animation 0.6s linear;
        }
        @keyframes ripple-animation {
            to {
                transform: scale(4);
                opacity: 0;
            }
        }
    `;
    document.head.appendChild(rippleStyle);

    // Apply ripple effect to all buttons
    const buttons = document.querySelectorAll('.btn');
    buttons.forEach(button => {
        button.addEventListener('click', createRipple);
    });

    // Add mouse tracking effect to course cards
    courseCards.forEach(card => {
        card.addEventListener('mousemove', function(e) {
            const rect = card.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            
            const centerX = rect.width / 2;
            const centerY = rect.height / 2;
            
            const rotateX = (y - centerY) / 10;
            const rotateY = (centerX - x) / 10;
            
            card.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateY(-5px)`;
        });
        
        card.addEventListener('mouseleave', function() {
            card.style.transform = '';
        });
    });

    // Newsletter subscription (placeholder)
    const newsletterForm = document.getElementById('newsletter-form');
    if (newsletterForm) {
        newsletterForm.addEventListener('submit', function(e) {
            e.preventDefault();
            const email = this.querySelector('input[type="email"]').value;
            
            // Simulate subscription
            alert('Thank you for subscribing! You\'ll receive updates about new courses.');
            this.reset();
        });
    }

    // Add scroll progress indicator
    const scrollProgress = document.createElement('div');
    scrollProgress.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 0;
        height: 3px;
        background: linear-gradient(90deg, #007BFF, #17A2B8);
        z-index: 10000;
        transition: width 0.1s ease;
    `;
    document.body.appendChild(scrollProgress);

    window.addEventListener('scroll', function() {
        const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
        const scrollHeight = document.documentElement.scrollHeight - document.documentElement.clientHeight;
        const scrollPercent = (scrollTop / scrollHeight) * 100;
        
        scrollProgress.style.width = scrollPercent + '%';
    });

    // Console welcome message
    console.log(`
    🎓 Welcome to CourseFlix AI!
    
    This landing page features:
    ✅ Modern dark theme design
    ✅ Responsive layout
    ✅ Interactive course cards
    ✅ Smooth animations
    ✅ Modal popups for course verification
    ✅ Professional UI/UX elements
    ✅ CPA Protection System
    
    Ready to unlock premium learning for free? 🚀
    `);
});

// CPA Protection Functions
function updateCpaModal(courseId, attempts) {
    const modalBody = document.querySelector('.modal-body');
    
    let urgencyText = '';
    if (attempts > 1) {
        urgencyText = `<p style="color: #ff6b6b; font-weight: 600;">⚠️ This is attempt #${attempts} - Complete verification now to access the course!</p>`;
    }
    
    modalBody.innerHTML = `
        ${urgencyText}
        <p>To access this premium course for free, please complete the human verification below:</p>
        <div class="verification-placeholder">
            <i class="fas fa-shield-alt"></i>
            <p>Human Verification Required</p>
            <div class="cpa-content" id="cpaContent-${courseId}">
                <!-- Actual CPA code will be inserted here -->
                <div class="fake-cpa-demo" style="
                    border: 2px solid #007BFF; 
                    padding: 20px; 
                    border-radius: 10px; 
                    text-align: center;
                    background: rgba(0,123,255,0.1);
                ">
                    <h4 style="color: #007BFF;">🤖 Verify You're Not a Robot</h4>
                    <p>Complete this step to access the course</p>
                    <button class="btn btn-primary" onclick="startCpaVerification('${courseId}')">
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

// Anti-bypass protection measures
function preventBypass() {
    // Disable right-click context menu
    document.addEventListener('contextmenu', function(e) {
        if (document.getElementById('courseModal').style.display === 'block') {
            e.preventDefault();
            showBypassWarning();
        }
    });
    
    // Disable F12, Ctrl+Shift+I, Ctrl+U
    document.addEventListener('keydown', function(e) {
        if (document.getElementById('courseModal').style.display === 'block') {
            if (e.key === 'F12' || 
                (e.ctrlKey && e.shiftKey && e.key === 'I') ||
                (e.ctrlKey && e.key === 'u')) {
                e.preventDefault();
                showBypassWarning();
            }
        }
    });
    
    // Detect console opening
    let devtools = {open: false};
    setInterval(function() {
        if (document.getElementById('courseModal').style.display === 'block') {
            if (window.outerHeight - window.innerHeight > 200) {
                if (!devtools.open) {
                    devtools.open = true;
                    showBypassWarning();
                }
            } else {
                devtools.open = false;
            }
        }
    }, 500);
}

// Show bypass warning
function showBypassWarning() {
    const warning = document.createElement('div');
    warning.style.cssText = `
        position: fixed;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        background: #ff4757;
        color: white;
        padding: 20px;
        border-radius: 10px;
        z-index: 10001;
        text-align: center;
        box-shadow: 0 10px 30px rgba(0,0,0,0.5);
    `;
    warning.innerHTML = `
        <h3><i class="fas fa-exclamation-triangle"></i> Warning!</h3>
        <p>Bypass attempt detected and blocked!</p>
        <p>Complete verification to access the course</p>
    `;
    document.body.appendChild(warning);
    
    setTimeout(() => {
        document.body.removeChild(warning);
    }, 3000);
}

// Real CPA verification system
function startCpaVerification(courseId) {
    // Get course data to find CPA link
    const course = getCourseById(courseId);
    
    if (!course) {
        console.error('Course not found:', courseId);
        return;
    }
    
    // Get CPA link from course data or use default
    let cpaLink = course.cpaLink || getDefaultCpaLink();
    
    if (!cpaLink) {
        console.warn('No CPA link found, using fallback simulation');
        simulateCpaCompletion(courseId);
        return;
    }
    
    // Store course ID for after CPA completion
    localStorage.setItem('pendingCourseId', courseId);
    localStorage.setItem('cpaStartTime', Date.now().toString());
    
    // Close current modal
    document.getElementById('courseModal').style.display = 'none';
    document.body.style.overflow = 'auto';
    
    // Show CPA redirect message
    showCpaRedirectMessage();
    
    // Redirect to CPA offer after short delay
    setTimeout(() => {
        // Open CPA link in new window/tab
        const cpaWindow = window.open(cpaLink, '_blank', 'width=800,height=600,scrollbars=yes,resizable=yes');
        
        if (cpaWindow) {
            // Set up completion detection
            setupCpaCompletionDetection(courseId, cpaWindow);
        } else {
            // Popup blocked, show instruction
            showPopupBlockedMessage(cpaLink);
        }
    }, 1500);
}

// Get course by ID from various sources
function getCourseById(courseId) {
    // First check allCourses (from courses-script.js)
    if (typeof allCourses !== 'undefined' && allCourses.length > 0) {
        const course = allCourses.find(c => c.id === courseId);
        if (course) return course;
    }
    
    // Check courseData (legacy)
    if (typeof courseData !== 'undefined' && courseData[courseId]) {
        return courseData[courseId];
    }
    
    // Check localStorage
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

// Get default CPA link from settings
function getDefaultCpaLink() {
    const cpaSettings = localStorage.getItem('cpaSettings');
    if (cpaSettings) {
        try {
            const settings = JSON.parse(cpaSettings);
            return settings.defaultCpaLink;
        } catch (e) {
            console.error('Error parsing CPA settings:', e);
        }
    }
    return null;
}

// Show CPA redirect message
function showCpaRedirectMessage() {
    const message = document.createElement('div');
    message.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: #007BFF;
        color: white;
        padding: 20px;
        border-radius: 10px;
        z-index: 10000;
        max-width: 300px;
        box-shadow: 0 5px 15px rgba(0,0,0,0.3);
    `;
    message.innerHTML = `
        <div style="display: flex; align-items: center; margin-bottom: 10px;">
            <i class="fas fa-external-link-alt" style="margin-right: 10px; font-size: 1.2rem;"></i>
            <strong>Redirecting to Verification</strong>
        </div>
        <p style="margin: 0; font-size: 0.9rem; line-height: 1.4;">Please complete the verification process in the new window to access your course.</p>
    `;
    
    document.body.appendChild(message);
    
    setTimeout(() => {
        if (message.parentNode) {
            message.parentNode.removeChild(message);
        }
    }, 8000);
}

// Show popup blocked message
function showPopupBlockedMessage(cpaLink) {
    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.style.cssText = `
        display: block;
        position: fixed;
        z-index: 10001;
        left: 0;
        top: 0;
        width: 100%;
        height: 100%;
        background-color: rgba(0, 0, 0, 0.8);
        backdrop-filter: blur(5px);
    `;
    
    modal.innerHTML = `
        <div class="modal-content" style="
            background: linear-gradient(135deg, #1a1a2e, #16213e);
            margin: 15% auto;
            padding: 2rem;
            border: 1px solid rgba(255, 255, 255, 0.2);
            border-radius: 20px;
            width: 90%;
            max-width: 500px;
            text-align: center;
            color: white;
        ">
            <div style="margin-bottom: 2rem;">
                <i class="fas fa-window-restore" style="font-size: 3rem; color: #ff6b6b; margin-bottom: 1rem;"></i>
                <h3 style="margin-bottom: 1rem; color: #ffffff;">Popup Blocked</h3>
                <p style="color: #b0b0b0; line-height: 1.6;">Your browser blocked the verification window. Please click the button below to complete verification manually.</p>
            </div>
            <div style="display: flex; gap: 1rem; justify-content: center; flex-wrap: wrap;">
                <a href="${cpaLink}" target="_blank" class="btn" style="
                    background: #007BFF;
                    color: white;
                    text-decoration: none;
                    padding: 12px 24px;
                    border-radius: 50px;
                    font-weight: 600;
                    display: inline-flex;
                    align-items: center;
                    gap: 8px;
                ">
                    <i class="fas fa-external-link-alt"></i>
                    Open Verification
                </a>
                <button onclick="this.closest('.modal').remove()" class="btn" style="
                    background: transparent;
                    color: #888;
                    border: 2px solid #888;
                    padding: 12px 24px;
                    border-radius: 50px;
                    font-weight: 600;
                    cursor: pointer;
                ">Cancel</button>
            </div>
            <p style="font-size: 0.8rem; color: #777; margin-top: 1rem;">After completing verification, return to this page and refresh.</p>
        </div>
    `;
    
    document.body.appendChild(modal);
}

// Setup CPA completion detection
function setupCpaCompletionDetection(courseId, cpaWindow) {
    const checkInterval = setInterval(() => {
        try {
            if (cpaWindow.closed) {
                clearInterval(checkInterval);
                // Wait a moment then check for completion
                setTimeout(() => {
                    checkCpaCompletion(courseId);
                }, 2000);
            }
        } catch (e) {
            // Window access error, continue checking
        }
    }, 1000);
    
    // Auto-cleanup after 10 minutes
    setTimeout(() => {
        clearInterval(checkInterval);
    }, 600000);
}

// Check if CPA was completed
function checkCpaCompletion(courseId) {
    const startTime = localStorage.getItem('cpaStartTime');
    const currentTime = Date.now();
    
    // If window was open for at least 30 seconds, assume completion
    if (startTime && (currentTime - parseInt(startTime)) > 30000) {
        completeCpaVerification(courseId);
    } else {
        // Show return message
        showCpaReturnMessage(courseId);
    }
}

// Complete CPA verification
function completeCpaVerification(courseId) {
    // Mark CPA as completed
    cpaCompleted[courseId] = true;
    localStorage.setItem('cpaCompletions', JSON.stringify(cpaCompleted));
    
    // Clean up
    localStorage.removeItem('pendingCourseId');
    localStorage.removeItem('cpaStartTime');
    
    // Show success message
    const successMsg = document.createElement('div');
    successMsg.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: #2ed573;
        color: white;
        padding: 20px;
        border-radius: 10px;
        z-index: 10000;
        max-width: 300px;
        box-shadow: 0 5px 15px rgba(0,0,0,0.3);
    `;
    successMsg.innerHTML = `
        <div style="display: flex; align-items: center; margin-bottom: 10px;">
            <i class="fas fa-check-circle" style="margin-right: 10px; font-size: 1.2rem;"></i>
            <strong>Verification Completed!</strong>
        </div>
        <p style="margin: 0; font-size: 0.9rem;">You can now access your course content.</p>
    `;
    
    document.body.appendChild(successMsg);
    
    setTimeout(() => {
        if (successMsg.parentNode) {
            successMsg.parentNode.removeChild(successMsg);
        }
    }, 5000);
    
    // Show course content after 2 seconds
    setTimeout(() => {
        const course = getCourseById(courseId);
        if (course) {
            showCourseContent(course);
        }
    }, 2000);
}

// Show return message if completion uncertain
function showCpaReturnMessage(courseId) {
    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.style.cssText = `
        display: block;
        position: fixed;
        z-index: 10001;
        left: 0;
        top: 0;
        width: 100%;
        height: 100%;
        background-color: rgba(0, 0, 0, 0.8);
        backdrop-filter: blur(5px);
    `;
    
    modal.innerHTML = `
        <div class="modal-content" style="
            background: linear-gradient(135deg, #1a1a2e, #16213e);
            margin: 15% auto;
            padding: 2rem;
            border: 1px solid rgba(255, 255, 255, 0.2);
            border-radius: 20px;
            width: 90%;
            max-width: 500px;
            text-align: center;
            color: white;
        ">
            <div style="margin-bottom: 2rem;">
                <i class="fas fa-question-circle" style="font-size: 3rem; color: #ffc107; margin-bottom: 1rem;"></i>
                <h3 style="margin-bottom: 1rem; color: #ffffff;">Verification Status</h3>
                <p style="color: #b0b0b0; line-height: 1.6;">Did you complete the verification process successfully?</p>
            </div>
            <div style="display: flex; gap: 1rem; justify-content: center; flex-wrap: wrap;">
                <button onclick="completeCpaVerification('${courseId}'); this.closest('.modal').remove();" class="btn" style="
                    background: #28a745;
                    color: white;
                    border: none;
                    padding: 12px 24px;
                    border-radius: 50px;
                    font-weight: 600;
                    cursor: pointer;
                ">
                    <i class="fas fa-check"></i> Yes, Completed
                </button>
                <button onclick="this.closest('.modal').remove();" class="btn" style="
                    background: transparent;
                    color: #888;
                    border: 2px solid #888;
                    padding: 12px 24px;
                    border-radius: 50px;
                    font-weight: 600;
                    cursor: pointer;
                ">No, Try Again</button>
            </div>
        </div>
    `;
    
    document.body.appendChild(modal);
}

// Fallback simulation for testing (keep for backward compatibility)
function simulateCpaCompletion(courseId) {
    completeCpaVerification(courseId);
}

// Show actual course content after CPA completion
function showCourseContent(course) {
    const contentModal = document.createElement('div');
    contentModal.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0,0,0,0.9);
        z-index: 10000;
        display: flex;
        align-items: center;
        justify-content: center;
    `;
    
    contentModal.innerHTML = `
        <div style="
            background: linear-gradient(135deg, #1a1a2e, #16213e);
            border-radius: 20px;
            padding: 3rem;
            max-width: 600px;
            text-align: center;
            color: white;
        ">
            <i class="fas fa-graduation-cap" style="font-size: 4rem; color: #2ed573; margin-bottom: 1rem;"></i>
            <h2 style="color: #2ed573; margin-bottom: 1rem;">🎉 Congratulations!</h2>
            <h3 style="margin-bottom: 1rem;">${course.title}</h3>
            <p style="color: #b0b0b0; margin-bottom: 2rem;">Course unlocked successfully! You can now start learning</p>
            
            <div style="
                background: rgba(255,255,255,0.05);
                border-radius: 10px;
                padding: 20px;
                margin: 20px 0;
                border: 1px solid rgba(255,255,255,0.1);
            ">
                <h4 style="color: #007BFF; margin-bottom: 10px;">📚 Course Contents:</h4>
                <ul style="text-align: left; color: #b0b0b0;">
                    <li>✅ Comprehensive Introduction</li>
                    <li>✅ Interactive Lessons</li>
                    <li>✅ Practical Projects</li>
                    <li>✅ Completion Certificate</li>
                </ul>
            </div>
            
            <div style="display: flex; gap: 15px; justify-content: center;">
                <button class="btn btn-primary" onclick="downloadCourse('${course.id}')">
                    <i class="fas fa-download"></i>
                    Download Course
                </button>
                <button class="btn btn-secondary" onclick="closeCourseModal()">
                    <i class="fas fa-times"></i>
                    إغلاق
                </button>
            </div>
        </div>
    `;
    
    contentModal.onclick = function(e) {
        if (e.target === contentModal) {
            document.body.removeChild(contentModal);
        }
    };
    
    document.body.appendChild(contentModal);
}

// Close course content modal
function closeCourseModal() {
    const modal = document.querySelector('div[style*="position: fixed"][style*="z-index: 10000"]');
    if (modal) {
        document.body.removeChild(modal);
    }
}

// Download course function - Authentication Required
function downloadCourse(courseId) {
    // Check if user is authenticated
    if (!window.userManager || !window.userManager.isAuthenticated()) {
        // Show login required modal
        window.userManager.requireAuthForDownload(courseId, () => downloadCourse(courseId));
        return;
    }
    
    // User is authenticated, proceed with download
    const savedCourses = localStorage.getItem('coursesData');
    if (savedCourses) {
        const courses = JSON.parse(savedCourses);
        const course = courses.find(c => c.id === courseId);
        if (course && course.downloadLink) {
            // Show success message
            if (typeof showNotification === 'function') {
                showNotification('Starting download...', 'success');
            }
            // Open download link in new window
            window.open(course.downloadLink, '_blank');
        } else {
            if (typeof showNotification === 'function') {
                showNotification('Sorry, download link is not available for this course', 'error');
            } else {
                alert('Sorry, download link is not available for this course');
            }
        }
    } else {
        if (typeof showNotification === 'function') {
            showNotification('Course data not available. Please refresh the page.', 'error');
        } else {
            alert('Course data not available. Please refresh the page.');
        }
    }
}

// Load data from admin panel
function loadDataFromAdmin() {
    // Load updated courses
    const savedCourses = localStorage.getItem('coursesData');
    if (savedCourses) {
        try {
            const adminCourses = JSON.parse(savedCourses);
            updateCoursesDisplay(adminCourses);
            console.log(`Loaded ${adminCourses.length} courses from admin panel`);
        } catch (e) {
            console.log('Error loading course data');
        }
    }
    
    // Load CPA settings
    const savedCpaSettings = localStorage.getItem('cpaSettings');
    if (savedCpaSettings) {
        try {
            const cpaSettings = JSON.parse(savedCpaSettings);
            // تحديث إعدادات الحماية
            updateProtectionSettings(cpaSettings);
        } catch (e) {
            console.log('Error loading CPA settings');
        }
    }
    
    // Load student testimonials
    const savedTestimonials = localStorage.getItem('testimonialsData');
    if (savedTestimonials) {
        try {
            const testimonials = JSON.parse(savedTestimonials);
            updateTestimonialsDisplay(testimonials);
        } catch (e) {
            console.log('Error loading student testimonials');
        }
    }
}

// تحديث عرض الكورسات
function updateCoursesDisplay(courses) {
    const coursesGrid = document.querySelector('.courses-grid');
    if (!coursesGrid || courses.length === 0) return;
    
    // مسح الكورسات الحالية
    coursesGrid.innerHTML = '';
    
    // إضافة الكورسات الجديدة
    courses.forEach(course => {
        const courseCard = createCourseCard(course);
        coursesGrid.appendChild(courseCard);
    });
    
    // إعادة ربط الأحداث
    rebindCourseEvents();
    
    // تحديث بيانات الكورسات العامة
    courseData = {};
    courses.forEach(course => {
        courseData[course.id] = {
            title: course.name,
            description: course.description
        };
    });
}

// إنشاء بطاقة كورس
function createCourseCard(course) {
    const courseCard = document.createElement('div');
    courseCard.className = 'course-card';
    courseCard.setAttribute('data-course', course.id);
    
    // تحديد تاغ الكورس
    const tagClass = getRandomTag();
    
    courseCard.innerHTML = `
        <div class="course-image">
            <i class="${course.icon}"></i>
            <span class="course-tag ${tagClass}">${getTagText(tagClass)}</span>
        </div>
        <div class="course-content">
            <h3>${course.name}</h3>
            <p>${course.description}</p>
            <div class="course-meta">
                <span class="duration"><i class="fas fa-clock"></i> ${course.duration} ساعة</span>
                <span class="students"><i class="fas fa-users"></i> ${formatNumber(course.students)} طالب</span>
            </div>
        </div>
    `;
    
    return courseCard;
}

// إعادة ربط أحداث الكورسات
function rebindCourseEvents() {
    const courseCards = document.querySelectorAll('.course-card');
    courseCards.forEach(card => {
        // إزالة الأحداث القديمة
        const newCard = card.cloneNode(true);
        card.parentNode.replaceChild(newCard, card);
        
        // إضافة أحداث جديدة
        newCard.addEventListener('click', function() {
            const courseId = this.getAttribute('data-course');
            const course = courseData[courseId];
            
            if (course) {
                // Check if CPA already completed for this course
                if (cpaCompleted[courseId]) {
                    // Redirect to actual course content
                    showCourseContent(course);
                    return;
                }
                
                // Track attempts
                if (!cpaAttempts[courseId]) {
                    cpaAttempts[courseId] = 0;
                }
                cpaAttempts[courseId]++;
                
                // Show CPA modal
                const modal = document.getElementById('courseModal');
                const modalTitle = document.getElementById('modalTitle');
                modalTitle.textContent = course.title;
                updateCpaModal(courseId, cpaAttempts[courseId]);
                modal.style.display = 'block';
                document.body.style.overflow = 'hidden';
                
                // Anti-bypass measures
                preventBypass();
                
                // Add pulse effect
                this.style.transform = 'scale(0.98)';
                setTimeout(() => {
                    this.style.transform = '';
                }, 150);
            }
        });
        
        // إضافة تأثيرات التمرير
        newCard.addEventListener('mouseenter', function() {
            this.style.transform = 'translateY(-8px) scale(1.02)';
        });
        
        newCard.addEventListener('mouseleave', function() {
            this.style.transform = '';
        });
    });
}

// وظائف مساعدة
function getRandomTag() {
    const tags = ['trending', 'new', 'hot'];
    return tags[Math.floor(Math.random() * tags.length)];
}

function getTagText(tagClass) {
    switch(tagClass) {
        case 'trending': return 'متداول';
        case 'new': return 'جديد';
        case 'hot': return 'مميز';
        default: return 'مميز';
    }
}

function formatNumber(num) {
    return num.toLocaleString('ar-SA');
}

// تحديث إعدادات الحماية
function updateProtectionSettings(settings) {
    // تحديث الإعدادات بناءً على إعدادات لوحة التحكم
    console.log('تم تحديث إعدادات الحماية:', settings);
}

// تحديث عرض آراء الطلاب
function updateTestimonialsDisplay(testimonials) {
    // إضافة قسم آراء الطلاب إذا لم يكن موجوداً
    if (testimonials.length > 0) {
        addTestimonialsSection(testimonials);
    }
}

// إضافة قسم آراء الطلاب
function addTestimonialsSection(testimonials) {
    const existingSection = document.getElementById('testimonials-section');
    if (existingSection) {
        existingSection.remove();
    }
    
    const testimonialsHTML = `
    <section id="testimonials-section" class="testimonials-section">
        <div class="container">
            <h2 class="section-title">آراء طلابنا</h2>
            <div class="testimonials-grid">
                ${testimonials.map(testimonial => `
                    <div class="testimonial-card">
                        <div class="testimonial-header">
                            <div class="student-info">
                                <h4>${testimonial.name}</h4>
                                <div class="rating">
                                    ${generateStars(testimonial.rating)}
                                </div>
                            </div>
                        </div>
                        <p class="testimonial-text">${testimonial.text}</p>
                        <small class="testimonial-date">${testimonial.date}</small>
                    </div>
                `).join('')}
            </div>
        </div>
    </section>
    `;
    
    // إدراج قبل قسم CTA النهائي
    const finalCta = document.querySelector('.final-cta');
    if (finalCta) {
        finalCta.insertAdjacentHTML('beforebegin', testimonialsHTML);
    }
}

// توليد نجوم التقييم
function generateStars(rating) {
    let stars = '';
    for (let i = 1; i <= 5; i++) {
        if (i <= rating) {
            stars += '<i class="fas fa-star"></i>';
        } else {
            stars += '<i class="far fa-star"></i>';
        }
    }
    return stars;
}

// Check user authentication state
function checkUserAuthState() {
    // Check locally saved data
    const userData = localStorage.getItem('currentUser');
    
    if (userData) {
        try {
            const user = JSON.parse(userData);
            updateUserUI(user);
        } catch (error) {
            console.error('خطأ في قراءة بيانات المستخدم:', error);
            showGuestUI();
        }
    } else {
        showGuestUI();
    }
    
    // Check Firebase Auth if available
    if (typeof firebase !== 'undefined' && firebase.auth) {
        firebase.auth().onAuthStateChanged(function(user) {
            if (user) {
                updateUserUI(user);
                // حفظ بيانات المستخدم محلياً
                const userData = {
                    uid: user.uid,
                    email: user.email,
                    displayName: user.displayName || '',
                    photoURL: user.photoURL || '',
                    emailVerified: user.emailVerified
                };
                localStorage.setItem('currentUser', JSON.stringify(userData));
            } else {
                showGuestUI();
                localStorage.removeItem('currentUser');
            }
        });
    }
}

// تحديث واجهة المستخدم المسجل
function updateUserUI(user) {
    const userMenu = document.getElementById('userMenu');
    const guestMenu = document.getElementById('guestMenu');
    const userName = document.getElementById('userName');
    const userAvatar = document.getElementById('userAvatar');
    
    if (userMenu && guestMenu && userName) {
        // إظهار قائمة المستخدم وإخفاء قائمة الضيوف
        userMenu.style.display = 'flex';
        guestMenu.style.display = 'none';
        
        // تحديث بيانات المستخدم
        userName.textContent = user.displayName || user.email?.split('@')[0] || 'مستخدم';
        
        // تحديث صورة المستخدم
        if (userAvatar) {
            if (user.photoURL) {
                userAvatar.src = user.photoURL;
                userAvatar.style.display = 'block';
            } else {
                // إنشاء أفاتار افتراضي
                userAvatar.src = generateAvatarUrl(user.displayName || user.email);
                userAvatar.style.display = 'block';
            }
        }
        
        console.log('👤 مرحباً بالمستخدم:', user.displayName || user.email);
    }
}

// إظهار واجهة الضيوف
function showGuestUI() {
    const userMenu = document.getElementById('userMenu');
    const guestMenu = document.getElementById('guestMenu');
    
    if (userMenu && guestMenu) {
        userMenu.style.display = 'none';
        guestMenu.style.display = 'flex';
    }
}

// توليد رابط أفاتار افتراضي
function generateAvatarUrl(name) {
    if (!name) name = 'User';
    const initial = name.charAt(0).toUpperCase();
    return `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=007BFF&color=fff&size=32&rounded=true`;
}

// تعديل وظيفة عرض محتوى الكورس للمستخدمين المسجلين
function showCourseContentForUser(course, user) {
    const contentModal = document.createElement('div');
    contentModal.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0,0,0,0.9);
        z-index: 10000;
        display: flex;
        align-items: center;
        justify-content: center;
    `;
    
    contentModal.innerHTML = `
        <div style="
            background: linear-gradient(135deg, #1a1a2e, #16213e);
            border-radius: 20px;
            padding: 3rem;
            max-width: 600px;
            text-align: center;
            color: white;
        ">
            <div style="margin-bottom: 2rem;">
                <img src="${user.photoURL || generateAvatarUrl(user.displayName || user.email)}" 
                     style="width: 60px; height: 60px; border-radius: 50%; margin-bottom: 1rem; border: 3px solid #007BFF;">
                <h3 style="color: #007BFF;">مرحباً ${user.displayName || 'بك'}</h3>
            </div>
            
            <i class="fas fa-graduation-cap" style="font-size: 4rem; color: #2ed573; margin-bottom: 1rem;"></i>
            <h2 style="color: #2ed573; margin-bottom: 1rem;">🎉 مبروك!</h2>
            <h3 style="margin-bottom: 1rem;">${course.title}</h3>
            <p style="color: #b0b0b0; margin-bottom: 2rem;">يمكنك الآن الوصول للكورس مباشرة كمستخدم مسجل!</p>
            
            <div style="
                background: rgba(255,255,255,0.05);
                border-radius: 10px;
                padding: 20px;
                margin: 20px 0;
                border: 1px solid rgba(255,255,255,0.1);
            ">
                <h4 style="color: #007BFF; margin-bottom: 10px;">📚 محتويات الكورس:</h4>
                <ul style="text-align: right; color: #b0b0b0;">
                    <li>✅ مقدمة شاملة</li>
                    <li>✅ دروس تفاعلية</li>
                    <li>✅ مشاريع عملية</li>
                    <li>✅ شهادة إتمام</li>
                </ul>
            </div>
            
            <div style="display: flex; gap: 15px; justify-content: center;">
                <button class="btn btn-primary" onclick="downloadCourseForUser('${course.id}', '${user.uid}')">
                    <i class="fas fa-download"></i>
                    وصول فوري
                </button>
                <button class="btn btn-secondary" onclick="closeCourseModal()">
                    <i class="fas fa-times"></i>
                    إغلاق
                </button>
            </div>
        </div>
    `;
    
    contentModal.onclick = function(e) {
        if (e.target === contentModal) {
            document.body.removeChild(contentModal);
        }
    };
    
    document.body.appendChild(contentModal);
}

// وصول فوري للكورس للمستخدمين المسجلين
function downloadCourseForUser(courseId, userId) {
    // حفظ وصول المستخدم للكورس
    const accessedCourses = JSON.parse(localStorage.getItem('accessedCourses') || '[]');
    if (!accessedCourses.includes(courseId)) {
        accessedCourses.push(courseId);
        localStorage.setItem('accessedCourses', JSON.stringify(accessedCourses));
    }
    
    // الحصول على رابط الكورس
    const savedCourses = localStorage.getItem('coursesData');
    if (savedCourses) {
        const courses = JSON.parse(savedCourses);
        const course = courses.find(c => c.id === courseId);
        if (course && course.downloadLink) {
            window.open(course.downloadLink, '_blank');
            closeCourseModal();
        } else {
            alert('رابط الكورس غير متاح حالياً');
        }
    }
     document.addEventListener('DOMContentLoaded', function() {
    if (typeof firebase === 'undefined') return;
    const db = firebase.firestore();

    function loadFeaturedCourses() {
        const grid = document.getElementById('featuredCoursesGrid');
        if (!grid) return;

        db.collection('courses').where('isFeatured', '==', true).limit(4).get().then(snapshot => {
            grid.innerHTML = '';
            snapshot.forEach(doc => {
                const course = doc.data();
                const courseCard = document.createElement('div');
                courseCard.className = 'course-card';
                courseCard.innerHTML = `
                    <div class="course-image"><i class="${course.icon}"></i></div>
                    <div class="course-content">
                        <h3>${course.name}</h3>
                        <p>${course.description}</p>
                    </div>`;
                grid.appendChild(courseCard);
            });
        });
    }

    function loadTestimonials() {
        const grid = document.getElementById('testimonialsGrid');
        if (!grid) return;
        
        const testimonialsData = [
            { name: 'Ahmed M.', rating: 5, text: 'Fantastic course! I learned so much about AI marketing and achieved amazing results.' },
            { name: 'Sarah K.', rating: 5, text: 'The best web development course I have ever taken. The explanations are clear and the examples are very practical.' },
            { name: 'Mohammed A.', rating: 4, text: 'Excellent content and practical applications. It helped me start my own project.' }
        ];

        grid.innerHTML = '';
        testimonialsData.forEach(testimonial => {
            const card = document.createElement('div');
            card.className = 'testimonial-card';
            card.innerHTML = `
                <div class="testimonial-header">
                    <div class="student-info"><h4>${testimonial.name}</h4><div class="rating">${'★'.repeat(testimonial.rating)}${'☆'.repeat(5 - testimonial.rating)}</div></div>
                </div>
                <p class="testimonial-text">"${testimonial.text}"</p>`;
            grid.appendChild(card);
        });
    }

    loadFeaturedCourses();
    loadTestimonials();
});

    // حفظ في Firestore إذا كان متاحاً
    if (typeof firebase !== 'undefined' && firebase.firestore && userId) {
        firebase.firestore().collection('users').doc(userId).update({
            coursesAccessed: firebase.firestore.FieldValue.arrayUnion(courseId),
            lastAccessAt: firebase.firestore.FieldValue.serverTimestamp()
        }).catch(error => {
            console.log('لا يمكن حفظ بيانات الوصول في Firestore:', error);
        });
    }
}