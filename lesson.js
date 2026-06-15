document.addEventListener('DOMContentLoaded', () => {
    // Check local storage for theme
    const savedTheme = localStorage.getItem('hsk-theme') || 'light';
    document.documentElement.setAttribute('data-theme', savedTheme);

    // Get Lesson ID from URL
    const urlParams = new URLSearchParams(window.location.search);
    const lessonId = parseInt(urlParams.get('id'));

    if (!lessonId) {
        showError('Không tìm thấy ID bài học');
        return;
    }

    async function loadLesson() {
        try {
            // First check if it's already in window.hskData (if loaded from index)
            // But usually lesson.html is loaded freshly, so we fetch directly
            const res = await fetch(`data/bai_${lessonId}.json`);
            if (!res.ok) throw new Error('Not found');
            const data = await res.json();
            renderLesson(data.lesson);
        } catch (error) {
            console.error("Error loading lesson:", error);
            if (window.location.protocol === 'file:') {
                showError('Lỗi CORS: Trình duyệt chặn việc đọc file JSON nội bộ. Bạn cần dùng Live Server hoặc GitHub Pages để xem.');
            } else {
                showError('Không tìm thấy dữ liệu bài học này.');
            }
        }
    }

    function showError(msg) {
        document.body.innerHTML = `
            <div class="app-container" style="text-align:center; padding: 50px;">
                <div class="glass-panel" style="padding: 3rem; border-radius: 16px;">
                    <h1 style="color: #ef4444; margin-bottom: 1rem;">Lỗi</h1>
                    <p style="margin-bottom: 2rem; color: var(--text-secondary)">${msg}</p>
                    <a href="index.html" class="btn-primary">Quay lại trang chủ</a>
                </div>
            </div>`;
    }

    let allVocabForFlashcards = [];

    function renderLesson(lesson) {
        // 1. Render Header info
        document.getElementById('lesson-title').textContent = lesson.title_vi || ('Bài ' + lesson.id);
        document.getElementById('lesson-desc').textContent = lesson.title_cn || '';

        // 2. Mark as complete logic
        const markCompleteBtn = document.getElementById('mark-complete-btn');
        let completedLessons = JSON.parse(localStorage.getItem('hsk-completed')) || [];
        
        function updateCompleteButton() {
            if (completedLessons.includes(lessonId)) {
                markCompleteBtn.textContent = 'Đã hoàn thành';
                markCompleteBtn.classList.add('completed');
            } else {
                markCompleteBtn.textContent = 'Đánh dấu hoàn thành';
                markCompleteBtn.classList.remove('completed');
            }
        }
        
        updateCompleteButton();

        markCompleteBtn.addEventListener('click', () => {
            if (completedLessons.includes(lessonId)) {
                completedLessons = completedLessons.filter(id => id !== lessonId);
            } else {
                completedLessons.push(lessonId);
            }
            localStorage.setItem('hsk-completed', JSON.stringify(completedLessons));
            updateCompleteButton();
        });

        // 3. Render Sections (Vocab, Grammar, etc.)
        const vocabListEl = document.getElementById('vocab-list');
        const grammarListEl = document.getElementById('grammar-list');
        
        vocabListEl.innerHTML = '';
        grammarListEl.innerHTML = '';
        
        let hasVocab = false;
        let hasGrammar = false;

        if (lesson.sections) {
            lesson.sections.forEach(section => {
                // Handle vocabulary
                if (section.vocabulary_list) {
                    hasVocab = true;
                    // Add section title if there are multiple sections
                    const secTitle = document.createElement('h3');
                    secTitle.style.cssText = 'grid-column: 1/-1; margin: 1rem 0; color: var(--text-secondary);';
                    secTitle.textContent = section.section_name;
                    vocabListEl.appendChild(secTitle);

                    section.vocabulary_list.forEach(v => {
                        allVocabForFlashcards.push(v);
                        const el = document.createElement('div');
                        el.className = 'vocab-item';
                        let examplesHtml = '';
                        if (v.examples && v.examples.length > 0) {
                            examplesHtml = `<div class="vocab-example">${v.examples.map(ex => `<div>${ex}</div>`).join('')}</div>`;
                        } else if (v.example) {
                            examplesHtml = `<div class="vocab-example">${v.example}</div>`;
                        }
                        
                        el.innerHTML = `
                            <div class="vocab-word">${v.word}</div>
                            <div class="vocab-pinyin">${v.pinyin}</div>
                            <div class="vocab-meaning">${v.meaning}</div>
                            ${v.type ? `<div style="font-size:0.85rem; color: var(--primary); margin-bottom: 0.5rem">[${v.type}]</div>` : ''}
                            ${examplesHtml}
                            ${v.notes ? `<div style="font-size:0.9rem; margin-top: 0.5rem; color: var(--text-secondary)"><i>Lưu ý: ${v.notes}</i></div>` : ''}
                        `;
                        vocabListEl.appendChild(el);
                    });
                }
                
                if (section.supplementary_vocabulary) {
                    hasVocab = true;
                    const secTitle = document.createElement('h3');
                    secTitle.style.cssText = 'grid-column: 1/-1; margin: 2rem 0 1rem 0; color: var(--text-secondary);';
                    secTitle.textContent = "Từ vựng bổ sung";
                    vocabListEl.appendChild(secTitle);

                    const tableWrapper = document.createElement('div');
                    tableWrapper.style.cssText = 'grid-column: 1/-1; overflow-x: auto; background: var(--bg-color); border: 1px solid var(--glass-border); border-radius: 12px;';
                    
                    let tableRows = '';
                    section.supplementary_vocabulary.forEach(v => {
                        allVocabForFlashcards.push(v);
                        tableRows += `
                            <tr>
                                <td class="vocab-table-word">${v.word}</td>
                                <td class="vocab-table-pinyin">${v.pinyin}</td>
                                <td>${v.meaning}</td>
                            </tr>
                        `;
                    });

                    tableWrapper.innerHTML = `
                        <table class="vocab-table">
                            <thead>
                                <tr>
                                    <th>Từ vựng</th>
                                    <th>Pinyin</th>
                                    <th>Ý nghĩa</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${tableRows}
                            </tbody>
                        </table>
                    `;
                    vocabListEl.appendChild(tableWrapper);
                }

                // Handle grammar
                if (section.grammar_points) {
                    hasGrammar = true;
                    section.grammar_points.forEach(g => {
                        const el = document.createElement('div');
                        el.className = 'grammar-item';
                        
                        // grammar point could be a string or object
                        if (typeof g === 'string') {
                            el.innerHTML = `<p>${g}</p>`;
                        } else {
                            let examplesHtml = '';
                            if (g.examples) {
                                examplesHtml = `<ul style="margin-top: 10px; margin-left: 20px; color: var(--text-secondary)">${g.examples.map(ex => `<li>${ex}</li>`).join('')}</ul>`;
                            } else if (g.example) {
                                examplesHtml = `<p style="margin-top: 10px; color: var(--text-secondary)"><i>Ví dụ: ${g.example}</i></p>`;
                            }
                            
                            let patternsHtml = '';
                            if (g.patterns) {
                                patternsHtml = `<ul style="margin-top: 10px; margin-left: 20px;">${g.patterns.map(p => `<li>${p}</li>`).join('')}</ul>`;
                            }

                            el.innerHTML = `
                                <h3 class="grammar-title">${g.title || 'Điểm ngữ pháp'}</h3>
                                ${g.structure ? `<p style="font-weight: 600; color: var(--success); margin-bottom: 0.5rem;">Cấu trúc: ${g.structure}</p>` : ''}
                                ${g.description ? `<p>${g.description}</p>` : ''}
                                ${patternsHtml}
                                ${examplesHtml}
                            `;
                        }
                        grammarListEl.appendChild(el);
                    });
                }
                
                // You can add more handling here for `conversation_samples` or `exercises` if desired in the future.
            });
        }

        if (!hasVocab) {
            vocabListEl.innerHTML = '<p style="grid-column: 1/-1; text-align: center; color: var(--text-secondary)">Không có dữ liệu từ vựng cho bài này.</p>';
        }
        if (!hasGrammar) {
            grammarListEl.innerHTML = '<p style="text-align: center; color: var(--text-secondary)">Không có dữ liệu ngữ pháp cho bài này.</p>';
        }

        // Initialize Flashcards
        initFlashcards();
    }

    // 4. Tab switching
    const tabBtns = document.querySelectorAll('.tab-btn');
    const tabContents = document.querySelectorAll('.tab-content');

    tabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            tabBtns.forEach(b => b.classList.remove('active'));
            tabContents.forEach(c => c.classList.remove('active'));
            
            btn.classList.add('active');
            document.getElementById(btn.dataset.target).classList.add('active');
        });
    });

    // 5. Flashcard Logic
    let currentFcIndex = 0;
    const flashcard = document.querySelector('.flashcard');
    
    function initFlashcards() {
        const fcWord = document.getElementById('fc-word');
        const fcPinyin = document.getElementById('fc-pinyin');
        const fcMeaning = document.getElementById('fc-meaning');
        const fcExample = document.getElementById('fc-example');
        const fcCounter = document.getElementById('fc-counter');

        if (allVocabForFlashcards.length === 0) {
            document.getElementById('tab-flashcard').innerHTML = '<div class="glass-panel" style="padding: 2rem; text-align: center;"><p>Chưa có từ vựng để tạo flashcard.</p></div>';
            return;
        }

        function renderFlashcard() {
            const v = allVocabForFlashcards[currentFcIndex];
            flashcard.classList.remove('flipped'); // always reset flip
            
            setTimeout(() => {
                fcWord.textContent = v.word;
                fcPinyin.textContent = v.pinyin;
                fcMeaning.textContent = v.meaning;
                
                let exampleText = '';
                if (v.examples && v.examples.length > 0) exampleText = v.examples[0];
                else if (v.example) exampleText = v.example;
                
                fcExample.textContent = exampleText;
                fcExample.style.display = exampleText ? 'block' : 'none';
                fcCounter.textContent = `${currentFcIndex + 1} / ${allVocabForFlashcards.length}`;
            }, 150);
        }

        renderFlashcard();

        flashcard.addEventListener('click', () => {
            flashcard.classList.toggle('flipped');
        });

        document.getElementById('fc-next').addEventListener('click', (e) => {
            e.stopPropagation();
            if (currentFcIndex < allVocabForFlashcards.length - 1) {
                currentFcIndex++;
                renderFlashcard();
            }
        });

        document.getElementById('fc-prev').addEventListener('click', (e) => {
            e.stopPropagation();
            if (currentFcIndex > 0) {
                currentFcIndex--;
                renderFlashcard();
            }
        });

        // Keyboard navigation
        document.addEventListener('keydown', (e) => {
            if (document.getElementById('tab-flashcard').classList.contains('active')) {
                if (e.key === 'ArrowRight' || e.key === ' ') {
                    e.preventDefault();
                    document.getElementById('fc-next').click();
                } else if (e.key === 'ArrowLeft') {
                    document.getElementById('fc-prev').click();
                } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
                    e.preventDefault();
                    flashcard.click();
                }
            }
        });
    }

    // Start loading
    loadLesson();
});
