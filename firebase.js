// 1. Імпорти Firebase
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";
import { getFirestore, doc, setDoc, getDoc } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

const firebaseConfig = {
    apiKey: "AIzaSyDoBR31Tu-ZJeMMRBQ_5Jk0sogBef4aOQo",
    authDomain: "you-will-be-the-ciso.firebaseapp.com",
    projectId: "you-will-be-the-ciso",
    storageBucket: "you-will-be-the-ciso.firebasestorage.app",
    messagingSenderId: "378201094782",
    appId: "1:378201094782:web:a7cbec1ae7c75930b5362f",
    measurementId: "G-NQQTTRJ6BR"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const googleProvider = new GoogleAuthProvider();

window.playerGameData = { answers: {}, score: 0, currentModuleId: 1 };

async function saveUserProgress(quizId, userAnswers, score, isCompleted = false) {
    const user = auth.currentUser;
    if (!user) return;
    try {
        const userDocRef = doc(db, "users_progress", user.uid);
        await setDoc(userDocRef, {
            email: user.email,
            lastUpdated: new Date().toISOString(),
            currentModuleId: window.playerGameData.currentModuleId,
            [`quizzes.${quizId}`]: { answers: userAnswers, score, completed: isCompleted }
        }, { merge: true });
    } catch (error) { console.error(error); }
}

onAuthStateChanged(auth, async (user) => {
    if (user) {
        const userGreeting = document.getElementById('user-greeting');
        if (userGreeting) userGreeting.innerText = user.email;
        try {
            const docSnap = await getDoc(doc(db, "users_progress", user.uid));
            if (docSnap.exists() && docSnap.data().quizzes?.["ciso_simulation_v1"]) {
                window.playerGameData.score = docSnap.data().quizzes["ciso_simulation_v1"].score || 0;
            }
        } catch (e) { console.error(e); }
    }
});

// 🔥 ЗАВЖДИ ПРАЦЮЮЧИЙ РЕНДЕР ОСТАННЬОГО БЛОКУ
window.renderFinalModule = function() {
    // Шукаємо контейнер за всіма можливими ID або створюємо його динамічно в кінці body
    let container = document.getElementById('module-12-container') 
                 || document.getElementById('game-container') 
                 || document.getElementById('app')
                 || document.querySelector('main');

    if (!container) {
        container = document.createElement('div');
        container.id = 'dynamic-final-container';
        document.body.appendChild(container);
    }

    container.innerHTML = `
        <div style="padding: 24px; background: #0f172a; color: white; border-radius: 12px; border: 2px solid #10b981; margin: 20px 0; font-family: sans-serif;">
            <h2 style="color: #34d399; font-size: 24px; margin-bottom: 12px;">🛡️ Фінальний модуль: Захист проєкту CISO</h2>
            <p style="color: #cbd5e1; margin-bottom: 16px;">Ви пройшли всі етапи симуляції. Час презентувати стратегію безпеки.</p>
            <div style="background: #1e293b; padding: 12px; border-radius: 8px; margin-bottom: 16px;">
                <p>Набрані бали: <b style="color: #34d399; font-size: 18px;">${window.playerGameData.score}</b></p>
            </div>
            <button onclick="window.completeFinalDefense()" style="width: 100%; padding: 12px; background: #059669; color: white; font-weight: bold; border: none; border-radius: 8px; cursor: pointer;">
                Завершити симуляцію та отримати сертифікат
            </button>
        </div>
    `;
};

window.completeFinalDefense = async function() {
    window.playerGameData.score += 50;
    await saveUserProgress("ciso_simulation_v1", window.playerGameData.answers, window.playerGameData.score, true);
    alert("🎉 Вітаємо! Фінальний захист успішно пройдено!");
};

window.handleAnswerClick = async function(questionId, selectedOption, isCorrect) {
    if (isCorrect) window.playerGameData.score += 10;
    window.playerGameData.answers[questionId] = { selected: selectedOption, correct: isCorrect, timestamp: new Date().toISOString() };
    await saveUserProgress("ciso_simulation_v1", window.playerGameData.answers, window.playerGameData.score, false);
};
