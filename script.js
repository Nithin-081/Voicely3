// DOM Elements

const sourceLanguage = document.getElementById('source-language');

const targetLanguage = document.getElementById('target-language');

const swapLanguagesBtn = document.getElementById('swap-languages');

const originalText = document.getElementById('original-text');

const translatedText = document.getElementById('translated-text');

const speakBtn = document.getElementById('speak-btn');

const translateBtn = document.getElementById('translate-btn');

const speakTranslationBtn = document.getElementById('speak-translation-btn');

const clearBtn = document.getElementById('clear-btn');

const saveBtn = document.getElementById('save-btn');

const darkModeBtn = document.getElementById('dark-mode-btn');

const copyOriginalBtn = document.getElementById('copy-original');

const copyTranslationBtn = document.getElementById('copy-translation');

const notification = document.getElementById('notification');

// Tab elements

const tabButtons = document.querySelectorAll('.tab-button');

const tabContents = document.querySelectorAll('.tab-content');

// Search elements

const historySearch = document.getElementById('history-search');

const phrasebookSearch = document.getElementById('phrasebook-search');

// Lists

const historyList = document.getElementById('history-list');

const phrasebookList = document.getElementById('phrasebook-list');

// Speech Recognition

const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

let recognition;

let isRecording = false;

// Initialize speech recognition if available

if (SpeechRecognition) {

    recognition = new SpeechRecognition();

    recognition.continuous = false;

    recognition.interimResults = true;

    recognition.lang = sourceLanguage.value;

    

    recognition.onresult = (event) => {

        let transcript = '';

        for (let i = event.resultIndex; i < event.results.length; i++) {

            if (event.results[i].isFinal) {

                transcript += event.results[i][0].transcript;

            }

        }

        if (transcript) {

            originalText.value = transcript;

            translateText();

        }

    };

    

    recognition.onerror = (event) => {

        showNotification('Error: ' + event.error, 'error');

        resetSpeakButton();

    };

    

    recognition.onend = () => {

        if (isRecording) {

            recognition.start();

        }

    };

} else {

    speakBtn.disabled = true;

    showNotification('Speech recognition not supported in your browser', 'error');

}

// Data storage

let translationHistory = JSON.parse(localStorage.getItem('voicely_history')) || [];

let savedPhrases = JSON.parse(localStorage.getItem('voicely_phrases')) || [];

let isDarkMode = JSON.parse(localStorage.getItem('voicely_dark_mode')) || false;

// Apply dark mode if enabled

if (isDarkMode) {

    document.body.classList.add('dark-mode');

}

// Initialize

renderHistory();

renderPhrasebook();

// Event Listeners

speakBtn.addEventListener('click', toggleRecording);

translateBtn.addEventListener('click', translateText);

speakTranslationBtn.addEventListener('click', speakTranslation);

clearBtn.addEventListener('click', clearText);

saveBtn.addEventListener('click', saveToPhrasebook);

darkModeBtn.addEventListener('click', toggleDarkMode);

copyOriginalBtn.addEventListener('click', () => copyToClipboard(originalText.value));

copyTranslationBtn.addEventListener('click', () => copyToClipboard(translatedText.value));

swapLanguagesBtn.addEventListener('click', swapLanguages);

sourceLanguage.addEventListener('change', updateRecognitionLanguage);

// Tab event listeners

tabButtons.forEach(button => {

    button.addEventListener('click', () => {

        const tabId = button.dataset.tab;

        

        tabButtons.forEach(btn => btn.classList.remove('active'));

        button.classList.add('active');

        

        tabContents.forEach(content => content.classList.remove('active'));

        document.getElementById(`${tabId}-tab`).classList.add('active');

    });

});

// Search event listeners

historySearch.addEventListener('input', () => {

    const query = historySearch.value.toLowerCase();

    const filtered = translationHistory.filter(item => 

        item.original.toLowerCase().includes(query) || 

        item.translation.toLowerCase().includes(query)

    );

    renderHistory(filtered);

});

phrasebookSearch.addEventListener('input', () => {

    const query = phrasebookSearch.value.toLowerCase();

    const filtered = savedPhrases.filter(item => 

        item.original.toLowerCase().includes(query) || 

        item.translation.toLowerCase().includes(query) ||

        item.category.toLowerCase().includes(query)

    );

    renderPhrasebook(filtered);

});

// Functions

function toggleRecording() {

    if (!isRecording) {

        startRecording();

    } else {

        stopRecording();

    }

}

function startRecording() {

    if (!recognition) return;

    

    isRecording = true;

    recognition.lang = sourceLanguage.value === 'auto' ? 'en-US' : getLanguageCode(sourceLanguage.value);

    recognition.start();

    

    speakBtn.innerHTML = '<i class="fas fa-stop"></i><span>Stop Recording</span>';

    speakBtn.classList.add('recording');

    speakBtn.style.backgroundColor = '#ef4444';

}

function stopRecording() {

    if (!recognition) return;

    

    isRecording = false;

    recognition.stop();

    

    resetSpeakButton();

}

function resetSpeakButton() {

    speakBtn.innerHTML = '<i class="fas fa-microphone"></i><span>Start Speaking</span>';

    speakBtn.classList.remove('recording');

    speakBtn.style.backgroundColor = '';

}

function updateRecognitionLanguage() {

    if (recognition && isRecording) {

        recognition.lang = sourceLanguage.value === 'auto' ? 'en-US' : getLanguageCode(sourceLanguage.value);

    }

}

function getLanguageCode(lang) {

    const languageMap = {

        'en': 'en-US',

        'es': 'es-ES',

        'fr': 'fr-FR',

        'de': 'de-DE',

        'it': 'it-IT',

        'pt': 'pt-BR',

        'ru': 'ru-RU',

        'ja': 'ja-JP',

        'ko': 'ko-KR',

        'zh': 'zh-CN',

        'ar': 'ar-SA',

        'hi': 'hi-IN'

    };

    return languageMap[lang] || 'en-US';

}

function swapLanguages() {

    const temp = sourceLanguage.value;

    sourceLanguage.value = targetLanguage.value;

    targetLanguage.value = temp;

    

    if (originalText.value && translatedText.value) {

        const tempText = originalText.value;

        originalText.value = translatedText.value;

        translatedText.value = tempText;

    }

    

    updateRecognitionLanguage();

    showNotification('Languages swapped', 'success');

}

async function translateText() {

    const text = originalText.value.trim();

    if (!text) {

        showNotification('Please enter text to translate', 'error');

        return;

    }

    

    translateBtn.innerHTML = '<span class="loading"></span><span>Translating...</span>';

    translateBtn.disabled = true;

    

    const source = sourceLanguage.value === 'auto' ? 'auto' : sourceLanguage.value;

    const target = targetLanguage.value;

    

    try {

        // Try multiple translation services

        let translatedTextValue = '';

        

        // Try LibreTranslate first

        try {

            translatedTextValue = await translateWithLibre(text, source, target);

        } catch (error) {

            console.log('LibreTranslate failed, trying MyMemory...');

            // Try MyMemory as fallback

            try {

                translatedTextValue = await translateWithMyMemory(text, source, target);

            } catch (error2) {

                console.log('MyMemory failed, trying Google Translate...');

                // Try Google Translate as last resort

                translatedTextValue = await translateWithGoogle(text, source, target);

            }

        }

        

        translatedText.value = translatedTextValue;

        saveToHistory(text, translatedTextValue, source, target);

        showNotification('Translation successful', 'success');

    } catch (error) {

        console.error('All translation services failed:', error);

        showNotification('Translation failed. Please try again later.', 'error');

    } finally {

        translateBtn.innerHTML = '<i class="fas fa-language"></i><span>Translate Text</span>';

        translateBtn.disabled = false;

    }

}

async function translateWithLibre(text, source, target) {

    const response = await fetch('https://libretranslate.com/translate', {

        method: 'POST',

        body: JSON.stringify({

            q: text,

            source: source,

            target: target,

            format: 'text'

        }),

        headers: {

            'Content-Type': 'application/json'

        }

    });

    

    if (!response.ok) {

        throw new Error('LibreTranslate API failed');

    }

    

    const data = await response.json();

    return data.translatedText;

}

async function translateWithMyMemory(text, source, target) {

    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=${source}|${target}`;

    

    const response = await fetch(url);

    

    if (!response.ok) {

        throw new Error('MyMemory API failed');

    }

    

    const data = await response.json();

    return data.responseData.translatedText;

}

async function translateWithGoogle(text, source, target) {

    // Using a simple Google Translate approach without API key

    // Note: This is a simplified approach and might not work for all languages

    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${source}&tl=${target}&dt=t&q=${encodeURIComponent(text)}`;

    

    const response = await fetch(url);

    

    if (!response.ok) {

        throw new Error('Google Translate API failed');

    }

    

    const data = await response.json();

    return data[0][0][0];

}

function speakTranslation() {

    const text = translatedText.value.trim();

    if (!text) {

        showNotification('No translation to speak', 'error');

        return;

    }

    

    if ('speechSynthesis' in window) {

        const utterance = new SpeechSynthesisUtterance(text);

        utterance.lang = getLanguageCode(targetLanguage.value);

        utterance.rate = 0.9;

        

        speakTranslationBtn.innerHTML = '<span class="loading"></span><span>Speaking...</span>';

        speakTranslationBtn.disabled = true;

        

        utterance.onend = () => {

            speakTranslationBtn.innerHTML = '<i class="fas fa-volume-up"></i><span>Speak Translation</span>';

            speakTranslationBtn.disabled = false;

        };

        

        speechSynthesis.speak(utterance);

    } else {

        showNotification('Text-to-speech not supported in your browser', 'error');

    }

}

function clearText() {

    originalText.value = '';

    translatedText.value = '';

    showNotification('Text cleared', 'success');

}

function saveToPhrasebook() {

    const original = originalText.value.trim();

    const translation = translatedText.value.trim();

    

    if (!original || !translation) {

        showNotification('Nothing to save', 'error');

        return;

    }

    

    const category = prompt('Enter a category for this phrase:');

    

    const phrase = {

        id: Date.now(),

        original,

        translation,

        source: sourceLanguage.value,

        target: targetLanguage.value,

        category: category || 'General',

        date: new Date().toISOString()

    };

    

    savedPhrases.unshift(phrase);

    localStorage.setItem('voicely_phrases', JSON.stringify(savedPhrases));

    renderPhrasebook();

    

    showNotification('Phrase saved to phrasebook', 'success');

}

function saveToHistory(original, translation, source, target) {

    const historyItem = {

        id: Date.now(),

        original,

        translation,

        source,

        target,

        date: new Date().toISOString()

    };

    

    translationHistory.unshift(historyItem);

    

    if (translationHistory.length > 50) {

        translationHistory = translationHistory.slice(0, 50);

    }

    

    localStorage.setItem('voicely_history', JSON.stringify(translationHistory));

    renderHistory();

}

function renderHistory(items = translationHistory) {

    historyList.innerHTML = '';

    

    if (items.length === 0) {

        historyList.innerHTML = '<p>No translation history yet</p>';

        return;

    }

    

    items.forEach(item => {

        const historyItem = document.createElement('div');

        historyItem.className = 'history-item';

        historyItem.innerHTML = `

            <div class="history-item-header">

                <span>${getLanguageName(item.source)} → ${getLanguageName(item.target)}</span>

                <span class="history-item-time">${formatDate(item.date)}</span>

            </div>

            <div class="history-item-text"><strong>Original:</strong> ${item.original}</div>

            <div class="history-item-text"><strong>Translation:</strong> ${item.translation}</div>

        `;

        

        historyItem.addEventListener('click', () => {

            sourceLanguage.value = item.source;

            targetLanguage.value = item.target;

            originalText.value = item.original;

            translatedText.value = item.translation;

        });

        

        historyList.appendChild(historyItem);

    });

}

function renderPhrasebook(items = savedPhrases) {

    phrasebookList.innerHTML = '';

    

    if (items.length === 0) {

        phrasebookList.innerHTML = '<p>No saved phrases yet</p>';

        return;

    }

    

    items.forEach(item => {

        const phraseItem = document.createElement('div');

        phraseItem.className = 'phrase-item';

        phraseItem.innerHTML = `

            <div class="phrase-item-header">

                <span>${getLanguageName(item.source)} → ${getLanguageName(item.target)}</span>

                <span class="phrase-item-category">${item.category}</span>

            </div>

            <div class="phrase-item-text"><strong>Original:</strong> ${item.original}</div>

            <div class="phrase-item-text"><strong>Translation:</strong> ${item.translation}</div>

        `;

        

        phraseItem.addEventListener('click', () => {

            sourceLanguage.value = item.source;

            targetLanguage.value = item.target;

            originalText.value = item.original;

            translatedText.value = item.translation;

        });

        

        phrasebookList.appendChild(phraseItem);

    });

}

function getLanguageName(code) {

    const languages = {

        'auto': 'Auto',

        'en': 'English',

        'es': 'Spanish',

        'fr': 'French',

        'de': 'German',

        'it': 'Italian',

        'pt': 'Portuguese',

        'ru': 'Russian',

        'ja': 'Japanese',

        'ko': 'Korean',

        'zh': 'Chinese',

        'ar': 'Arabic',

        'hi': 'Hindi'

    };

    return languages[code] || code;

}

function formatDate(dateString) {

    const date = new Date(dateString);

    return date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});

}

function copyToClipboard(text) {

    if (!text) {

        showNotification('Nothing to copy', 'error');

        return;

    }

    

    navigator.clipboard.writeText(text)

        .then(() => {

            showNotification('Copied to clipboard', 'success');

        })

        .catch(err => {

            showNotification('Failed to copy: ' + err, 'error');

        });

}

function toggleDarkMode() {

    document.body.classList.toggle('dark-mode');

    isDarkMode = !isDarkMode;

    localStorage.setItem('voicely_dark_mode', JSON.stringify(isDarkMode));

    

    if (isDarkMode) {

        darkModeBtn.innerHTML = '<i class="fas fa-sun"></i><span>Light Mode</span>';

    } else {

        darkModeBtn.innerHTML = '<i class="fas fa-moon"></i><span>Dark Mode</span>';

    }

    

    showNotification(`Dark mode ${isDarkMode ? 'enabled' : 'disabled'}`, 'success');

}

function showNotification(message, type) {

    notification.textContent = message;

    notification.className = 'notification ' + type;

    notification.classList.add('show');

    

    setTimeout(() => {

        notification.classList.remove('show');

    }, 3000);

}