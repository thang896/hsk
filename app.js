document.addEventListener('DOMContentLoaded', () => {
    // 1. Theme Management
    const themeToggle = document.getElementById('theme-toggle');
    const sunIcon = document.querySelector('.sun-icon');
    const moonIcon = document.querySelector('.moon-icon');
    
    const savedTheme = localStorage.getItem('hsk-theme') || 'light';
    document.documentElement.setAttribute('data-theme', savedTheme);
    updateThemeIcon(savedTheme);

    themeToggle.addEventListener('click', () => {
        const currentTheme = document.documentElement.getAttribute('data-theme');
        const newTheme = currentTheme === 'light' ? 'dark' : 'light';
        document.documentElement.setAttribute('data-theme', newTheme);
        localStorage.setItem('hsk-theme', newTheme);
        updateThemeIcon(newTheme);
    });

    function updateThemeIcon(theme) {
        if (theme === 'dark') {
            sunIcon.style.display = 'none';
            moonIcon.style.display = 'block';
        } else {
            sunIcon.style.display = 'block';
            moonIcon.style.display = 'none';
        }
    }

    // 2. Data Loading & Rendering
    const lessonGrid = document.getElementById('lesson-grid');
    let hskData = [];
    let completedLessons = JSON.parse(localStorage.getItem('hsk-completed')) || [];

    async function loadData() {
        lessonGrid.innerHTML = `
            <div class="glass-panel" style="grid-column: 1/-1; padding: 2rem; text-align: center; border-radius: var(--border-radius)">
                <h3 style="margin-bottom: 1rem">Đang tải dữ liệu...</h3>
                <div class="loader"></div>
            </div>
        `;

        try {
            const promises = [];
            // Giả sử có tối đa 20 bài học
            for (let i = 1; i <= 20; i++) {
                promises.push(
                    fetch(`data/bai_${i}.json`)
                        .then(res => {
                            if (!res.ok) throw new Error('Not found');
                            return res.json();
                        })
                        .catch(() => null)
                );
            }

            const results = await Promise.all(promises);
            hskData = results.filter(r => r !== null && r.lesson).map(r => r.lesson);

            if (hskData.length === 0) {
                // Kiểm tra lỗi CORS khi mở file local
                if (window.location.protocol === 'file:') {
                    showCorsError();
                } else {
                    lessonGrid.innerHTML = `
                        <div class="glass-panel" style="grid-column: 1/-1; padding: 2rem; text-align: center; border-radius: var(--border-radius)">
                            <h3 style="margin-bottom: 1rem">Chưa có dữ liệu bài học</h3>
                            <p style="color: var(--text-secondary)">Vui lòng tạo các file JSON trong thư mục <code>data/</code> (ví dụ: data/bai_1.json).</p>
                        </div>
                    `;
                }
                return;
            }

            // Save to window for global access if needed
            window.hskData = hskData;
            renderLessons();

        } catch (error) {
            console.error("Error loading data:", error);
            if (window.location.protocol === 'file:') {
                showCorsError();
            }
        }
    }

    function showCorsError() {
        lessonGrid.innerHTML = `
            <div class="glass-panel" style="grid-column: 1/-1; padding: 2rem; text-align: center; border-radius: var(--border-radius); border-color: #ef4444;">
                <h3 style="margin-bottom: 1rem; color: #ef4444;">Không thể tải dữ liệu (Lỗi CORS)</h3>
                <p style="color: var(--text-secondary); margin-bottom: 1rem;">Trình duyệt web chặn việc đọc trực tiếp các file <code>.json</code> khi bạn mở file HTML từ ổ cứng (chế độ <code>file://</code>).</p>
                <div style="background: rgba(239, 68, 68, 0.1); padding: 1rem; border-radius: 8px; text-align: left; display: inline-block;">
                    <strong>Cách khắc phục:</strong>
                    <ol style="margin-top: 0.5rem; margin-left: 1.5rem; line-height: 1.6;">
                        <li>Cài đặt extension <b>Live Server</b> trong VSCode và chạy qua Live Server.</li>
                        <li>Hoặc đẩy code lên <b>GitHub Pages</b> để xem online.</li>
                        <li>Hoặc chạy lệnh Python: <code>python -m http.server</code> trong thư mục HSK.</li>
                    </ol>
                </div>
            </div>
        `;
    }

    function renderLessons(filter = 'all') {
        lessonGrid.innerHTML = '';

        let filteredData = hskData;
        if (filter === 'completed') {
            filteredData = hskData.filter(lesson => completedLessons.includes(lesson.id));
        } else if (filter === 'pending') {
            filteredData = hskData.filter(lesson => !completedLessons.includes(lesson.id));
        }

        filteredData.forEach(lesson => {
            const isCompleted = completedLessons.includes(lesson.id);
            
            // Đếm tổng số từ vựng từ tất cả các phần có chứa danh sách từ vựng
            let vocabCount = 0;
            if (lesson.sections) {
                lesson.sections.forEach(section => {
                    if (section.vocabulary_list) vocabCount += section.vocabulary_list.length;
                    if (section.supplementary_vocabulary) vocabCount += section.supplementary_vocabulary.length;
                });
            }
            
            const card = document.createElement('div');
            card.className = 'lesson-card';
            card.innerHTML = `
                <div class="card-header">
                    <div>
                        <h3 class="lesson-title">${lesson.title_vi || 'Bài ' + lesson.id}</h3>
                        <p class="lesson-desc" style="margin-top: 5px">${lesson.title_cn || ''}</p>
                    </div>
                    <span class="status-badge ${isCompleted ? 'completed' : ''}">${isCompleted ? 'Đã xong' : 'Chưa học'}</span>
                </div>
                <div class="card-footer">
                    <div class="item-count">
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"></path></svg>
                        ${vocabCount} từ vựng
                    </div>
                    <a href="lesson.html?id=${lesson.id}" class="btn-primary">Học ngay</a>
                </div>
            `;
            lessonGrid.appendChild(card);
        });
        
        updateProgress();
    }

    // 3. Progress Tracking
    function updateProgress() {
        if (hskData.length === 0) return;
        
        const total = hskData.length;
        const completed = hskData.filter(l => completedLessons.includes(l.id)).length;
        const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;
        
        const circle = document.getElementById('overall-progress-circle');
        const text = document.getElementById('overall-progress-text');
        
        circle.style.setProperty('--progress', `${percentage * 3.6}deg`);
        text.textContent = `${percentage}%`;
    }

    // 4. Filtering
    const filterPills = document.querySelectorAll('.pill');
    filterPills.forEach(pill => {
        pill.addEventListener('click', (e) => {
            filterPills.forEach(p => p.classList.remove('active'));
            e.target.classList.add('active');
            renderLessons(e.target.dataset.filter);
        });
    });

    // Start loading
    loadData();
});
