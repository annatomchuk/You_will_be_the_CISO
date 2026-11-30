// 1. Імпорти Firebase (працюють прямо у браузері через type="module")
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";
import { getFirestore, doc, setDoc, getDoc } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

// 2. Ваші налаштування Firebase
const firebaseConfig = {
    apiKey: "AIzaSyDoBR31Tu-ZJeMMRBQ_5Jk0sogBef4aOQo",
    authDomain: "you-will-be-the-ciso.firebaseapp.com",
    projectId: "you-will-be-the-ciso",
    storageBucket: "you-will-be-the-ciso.firebasestorage.app",
    messagingSenderId: "378201094782",
    appId: "1:378201094782:web:a7cbec1ae7c75930b5362f",
    measurementId: "G-NQQTTRJ6BR"
};

// 3. Ініціалізація
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const googleProvider = new GoogleAuthProvider();

// Глобальний об'єкт для збору відповідей гравця та стану
window.playerGameData = {
    answers: {},
    score: 0,
    currentModuleId: 1
};

// Гарантуємо наявність об'єкта варіантів для фінального блоку, щоб уникнути ReferenceError
if (typeof window.finalModuleVariants === 'undefined') {
    window.finalModuleVariants = {
        1: { title: "Фінальний захист: Аудит безпеки", tasks: [] }
    };
}
// Псевдонім для сумісності з різними частинами коду
const finalModuleData = window.finalModuleVariants;


// ==========================================================
// 4. ФУНКЦІЯ ЗБЕРЕЖЕННЯ ПРОГРЕСУ В БАЗУ ДАНИХ (FIRESTORE)
// ==========================================================
async function saveUserProgress(quizId, userAnswers, score, isCompleted = false) {
    const user = auth.currentUser;
    
    if (!user) {
        console.warn("Користувач не авторизований. Прогрес не збережено у базі.");
        return;
    }

    try {
        const userDocRef = doc(db, "users_progress", user.uid);
        
        const progressData = {
            email: user.email,
            lastUpdated: new Date().toISOString(),
            currentModuleId: window.playerGameData.currentModuleId,
            [`quizzes.${quizId}`]: {
                answers: userAnswers,
                score: score,
                completed: isCompleted
            }
        };

        await setDoc(userDocRef, progressData, { merge: true });
        console.log("✅ Прогрес успішно збережено у Firestore!");
        
    } catch (error) {
        console.error("❌ Помилка при збереженні прогресу: ", error);
    }
}

window.saveGameToCloud = async function() {
    await saveUserProgress("ciso_simulation_v1", window.playerGameData.answers, window.playerGameData.score, false);
};


// ==========================================================
// 5. ВІДСТЕЖЕННЯ СТАНУ ТА ВІДНОВЛЕННЯ З БАЗИ
// ==========================================================
onAuthStateChanged(auth, async (user) => {
    const userGreeting = document.getElementById('user-greeting');
    
    if (user) {
        console.log("Користувач увійшов:", user.email);
        if (userGreeting) {
            userGreeting.innerText = user.email;
        }

        // 📥 Завантажуємо збережений прогрес із Firestore при вході
        try {
            const userDocRef = doc(db, "users_progress", user.uid);
            const docSnap = await getDoc(userDocRef);

            if (docSnap.exists()) {
                const data = docSnap.data();
                
                if (data.quizzes && data.quizzes["ciso_simulation_v1"]) {
                    const savedQuiz = data.quizzes["ciso_simulation_v1"];
                    window.playerGameData.answers = savedQuiz.answers || {};
                    window.playerGameData.score = savedQuiz.score || 0;
                    console.log("📂 Прогрес успішно відновлено з бази! Бали:", window.playerGameData.score);
                }

                if (data.currentModuleId && typeof window.switchModule === 'function') {
                    window.playerGameData.currentModuleId = data.currentModuleId;
                }
            } else {
                console.log("✨ Новий користувач, створюємо початковий запис у базі...");
                await saveUserProgress("ciso_simulation_v1", {}, 0, false);
            }
        } catch (error) {
            console.error("❌ Помилка при завантаженні прогресу:", error);
        }

    } else {
        console.log("Користувач вийшов або не ввійшов.");
        if (userGreeting) {
            userGreeting.innerText = "Увійти через Google";
        }
    }
});


// ==========================================================
// 6. ЛОГІКА КНОПКИ ВХОДУ ТА РЕНДЕРИНГ ФІНАЛЬНОГО БЛОКУ
// ==========================================================
document.addEventListener("DOMContentLoaded", () => {
    const googleLoginBtn = document.getElementById('google-login-btn');

    if (googleLoginBtn) {
        googleLoginBtn.addEventListener('click', async () => {
            if (auth.currentUser) {
                try {
                    await signOut(auth);
                    console.log("✅ Користувач вийшов із системи");
                } catch (error) {
                    console.error("❌ Помилка виходу:", error);
                }
                return;
            }

            try {
                const isMobile = /Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
                if (isMobile) {
                    await signInWithRedirect(auth, googleProvider);
                } else {
                    const result = await signInWithPopup(auth, googleProvider);
                    console.log("✅ Успішний вхід:", result.user.email);
                }
            } catch (error) {
                console.error("❌ Помилка входу через Google:", error);
                alert("Не вдалося увійти: " + error.message);
            }
        });
    }

    // 🚀 ГАРАНТОВАНИЙ РЕНДЕРИНГ ОСТАННЬОГО БЛОКУ (МОДУЛЯ 12)
    window.renderFinalModule = function() {
        const container = document.getElementById('module-12-container') || document.getElementById('game-container');
        if (!container) {
            console.warn("⚠️ Контейнер для фінального модуля не знайдено в DOM.");
            return;
        }

        container.innerHTML = `
            <div class="p-6 bg-slate-900 text-white rounded-xl shadow-2xl border border-emerald-500/30">
                <h2 class="text-2xl font-bold text-emerald-400 mb-4">🛡️ Фінальний модуль: Захист проєкту CISO</h2>
                <p class="text-slate-300 mb-4">Ви пройшли всі етапи симуляції. Час презентувати вашу стратегію безпеки та захистити бюджет перед радою директорів.</p>
                <div class="bg-slate-800 p-4 rounded-lg border border-slate-700 mb-4">
                    <p class="text-sm text-slate-400">Набрані бали за симуляцію: <span class="text-emerald-400 font-bold text-lg">${window.playerGameData.score}</span></p>
                </div>
                <button onclick="window.completeFinalDefense()" class="w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-lg transition-all shadow-lg">
                    Завершити симуляцію та отримати сертифікат
                </button>
            </div>
        `;
    };

    window.completeFinalDefense = async function() {
        window.playerGameData.score += 50; // Бонус за фініш
        await saveUserProgress("ciso_simulation_v1", window.playerGameData.answers, window.playerGameData.score, true);
        alert("🎉 Вітаємо! Фінальний захист успішно пройдено!");
    };
});

// Експорт функцій для інтерактиву в HTML
window.handleAnswerClick = async function(questionId, selectedOption, isCorrect) {
    if (isCorrect) {
        window.playerGameData.score += 10;
    }

    window.playerGameData.answers[questionId] = {
        selected: selectedOption,
        correct: isCorrect,
        timestamp: new Date().toISOString()
    };

    await saveUserProgress(
        "ciso_simulation_v1",
        window.playerGameData.answers,
        window.playerGameData.score,
        false
    );
};
