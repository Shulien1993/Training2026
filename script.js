// SUPABASE CONNECTION

const SUPABASE_URL = "https://mebnvbaglydeegzfjotz.supabase.co";
const SUPABASE_KEY = "sb_publishable_vlA-cs_kUFXtN0AZ5fGNZA_6hc7VWHV";

const supabaseClient = supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);

// SUPABASE AUTHENTICATION

async function loginToSupabase() {
    const { data: { session }, error: sessionError } =
        await supabaseClient.auth.getSession();

    if (sessionError) {
        console.error("Kunde inte kontrollera inloggningen:", sessionError);
        return false;
    }

    // Redan inloggad
    if (session) {
        return true;
    }

    // Första inloggningen på enheten
    const email = prompt("Ange din e-postadress:");
    if (!email) return false;

    const password = prompt("Ange ditt lösenord:");
    if (!password) return false;

    const { error } = await supabaseClient.auth.signInWithPassword({
        email,
        password
    });

    if (error) {
        console.error("Inloggningen misslyckades:", error);
        alert("Kunde inte logga in. Kontrollera dina uppgifter.");
        return false;
    }

    console.log("Inloggad i Supabase!");
    return true;
}

const contentArea = document.getElementById("contentArea");
const workoutPanel = document.getElementById("workoutPanel");
const sectionTitle = document.getElementById("sectionTitle");
const backBtn = document.getElementById("backBtn");
const completeWorkoutBtn = document.getElementById("completeWorkoutBtn");

const personalBest = document.getElementById("personalBest");
const completedWorkouts = document.getElementById("completedWorkouts");
const personalBestLabel = document.getElementById("personalBestLabel");

const intervalStatCard = document.getElementById("intervalStatCard");
const intervalBest = document.getElementById("intervalBest");
const intervalBestLabel = document.getElementById("intervalBestLabel");
const latestRunningTime =
    document.getElementById("latestRunningTime");

const latestIntervalTime =
    document.getElementById("latestIntervalTime");

const completedWorkoutsLabel =
    document.getElementById("completedWorkoutsLabel");

const tabButtons = document.querySelectorAll(".tab-btn");

// SETTINGS

const settingsBtn = document.getElementById("settingsBtn");
const settingsMenu = document.getElementById("settingsMenu");
const resetWorkoutsBtn = document.getElementById("resetWorkoutsBtn");

// Öppna och stäng inställningsmenyn

settingsBtn.addEventListener("click", function (event) {

    event.stopPropagation();

    settingsMenu.classList.toggle("hidden");

    settingsBtn.setAttribute(
        "aria-expanded",
        !settingsMenu.classList.contains("hidden")
    );

});

// Stäng menyn om man klickar utanför

document.addEventListener("click", function (event) {

    if (!event.target.closest(".settings-container")) {

        settingsMenu.classList.add("hidden");

        settingsBtn.setAttribute("aria-expanded", "false");

    }

});

// RESET WORKOUTS

resetWorkoutsBtn.addEventListener("click", function () {

    const confirmed = confirm(
        "Vill du återställa alla markerade set och övningar?\n\n" +
        "Dina genomförda träningspass och träningsresultat påverkas inte."
    );

    if (!confirmed) return;

    // Ta bort alla klarmarkeringar
    completedSets = {};

    // Spara lokalt och i Supabase
    saveCompletedSets();

    // Uppdatera sidan
    renderPage();

    // Stäng inställningsmenyn
    settingsMenu.classList.add("hidden");

    settingsBtn.setAttribute("aria-expanded", "false");

});

let activeWorkout = "Alla";
let activeExercise = null;

let workoutCount = JSON.parse(localStorage.getItem("workoutCount")) || {
    Rygg: 20,
    Ben: 19,
    Bröst: 21,
    Axlar: 21,
    Armar: 18,
    Kondition: 15
};

let completedSets = JSON.parse(localStorage.getItem("completedSets")) || {};
let runningSessions = JSON.parse(localStorage.getItem("runningSessions")) || [];
let exerciseNotes = {};

const workoutTemplates = {
    Rygg: {
        "Deadlift ( Barbell )": {
            repTarget: "4 - 6",
            setTarget: "3 - 4",
            sets: [
                { set: 1, weight: 105, reps: 6 },
                { set: 2, weight: 105, reps: 6 },
                {
                    set: 3, weight: 105, reps: 6
                }
            ]
        },

        "Chin Ups ( Bodyweight )": {
            repTarget: "6 - 10",
            setTarget: "1 - 4",
            sets: [
                { set: 1, weight: "BW", reps: 7 },
                { set: 2, weight: "BW", reps: 7 },
                { set: 3, weight: "BW", reps: 6 },
                { set: 4, weight: "BW", reps: 6 }
            ]
        },

        "Barbell Bent Over Row": {
            repTarget: "6 - 10",
            setTarget: "3 - 4",
            sets: [
                { set: 1, weight: 42.5, reps: 10 },
                { set: 2, weight: 42.5, reps: 10 },
                { set: 3, weight: 42.5, reps: 9 }
            ]
        },

        "Single Arm Row ( Dumbbell )": {
            repTarget: "10 - 15",
            setTarget: "1 - 3",
            sets: [
                { set: 1, weight: 20, reps: 15 },
                { set: 2, weight: 20, reps: 15 },
                { set: 3, weight: 20, reps: 15 }
            ]
        },

        "Neck Extensions": {
            repTarget: "15 - 25",
            setTarget: "1 - 3",
            sets: [
                { set: 1, weight: 1.25, reps: 24 },
                { set: 2, weight: 1.25, reps: 17 },
                { set: 3, weight: 1.25, reps: 15 }
            ]
        }
    },

    Rygg_Gym: {
        "Deadlift ( Barbell )": {
            repTarget: "4 - 6",
            setTarget: "3 - 4",
            sets: [
                { set: 1, weight: 105, reps: 6 },
                { set: 2, weight: 105, reps: 6 },
                { set: 3, weight: 105, reps: 4 }
            ]
        },

        "Lat Pulldown Machine": {
            repTarget: "8 - 12",
            setTarget: "1 - 3",
            sets: [
                { set: 1, weight: 60, reps: 8 },
                { set: 2, weight: 60, reps: 8 },
                { set: 3, weight: 60, reps: 8 }
            ]
        },

        "Chest Supported Row Machine": {
            repTarget: "8 - 12",
            setTarget: "1 - 3",
            sets: [
                { set: 1, weight: 40, reps: 8 },
                { set: 2, weight: 40, reps: 8 },
                { set: 3, weight: 40, reps: 8 }
            ]
        },

        "Single Arm High Cable Row": {
            repTarget: "10 - 12",
            setTarget: "1 - 3",
            sets: [
                { set: 1, weight: 30, reps: 10 },
                { set: 2, weight: 30, reps: 10 },
                { set: 3, weight: 30, reps: 10 }
            ]
        },

        "Straight Arm Cable Pulldown": {
            repTarget: "12 - 15",
            setTarget: "1 - 2",
            sets: [
                { set: 1, weight: 50, reps: 12 },
                { set: 2, weight: 50, reps: 12 },
                { set: 3, weight: 50, reps: 12 }
            ]
        },

        "Neck Extensions": {
            repTarget: "15 - 25",
            setTarget: "1 - 3",
            sets: [
                { set: 1, weight: 1.50, reps: 22 },
                { set: 2, weight: 1.50, reps: 17 },
                { set: 3, weight: 1.50, reps: 15 }
            ]
        }
    },

    Bröst: {
        "Bench Press ( Barbell )": {
            repTarget: "4 - 6",
            setTarget: "2 - 4",
            sets: [
                { set: 1, weight: 65, reps: 6 },
                { set: 2, weight: 65, reps: 6 },
                { set: 3, weight: 65, reps: 6 },
                { set: 4, weight: 65, reps: 5 }
            ]
        },

        "Incline Bench Press ( Barbell )": {
            repTarget: "6 - 10",
            setTarget: "2 - 4",
            sets: [
                { set: 1, weight: 67.5, reps: 6 },
                { set: 2, weight: 67.5, reps: 6 },
                { set: 3, weight: 67.5, reps: 6 }
            ]
        },

        "Chest Flyes ( Dumbell )": {
            repTarget: "12 - 15",
            setTarget: "1 - 3",
            sets: [
                { set: 1, weight: 17.5, reps: 14 },
                { set: 2, weight: 17.5, reps: 12 },
                { set: 3, weight: 17.5, reps: 12 }
            ]
        },

        "Pullover ( Dumbell )": {
            repTarget: "10 - 15",
            setTarget: "1 - 3",
            sets: [
                { set: 1, weight: 20, reps: 15 },
                { set: 2, weight: 20, reps: 14 },
                { set: 3, weight: 20, reps: 12 }
            ]
        },

        "Abs Wheel Rollout": {
            repTarget: "11 - 16",
            setTarget: "1 - 3",
            sets: [
                { set: 1, weight: "BW", reps: 16 },
                { set: 2, weight: "BW", reps: 16 },
                { set: 3, weight: "BW", reps: 16 }
            ]
        },
    },

        Bröst_Gym: {
        "Bench Press ( Barbell )": {
            repTarget: "4 - 6",
            setTarget: "3 - 4",
            sets: [
                { set: 1, weight: 65, reps: 6 },
                { set: 2, weight: 65, reps: 6 },
                { set: 3, weight: 65, reps: 6 },
                { set: 4, weight: 65, reps: 5 }
            ]
        },

        "Incline Chest Press Machine": {
            repTarget: "8 - 12",
            setTarget: "1 - 3",
            sets: [
                { set: 1, weight: 60, reps: 8 },
                { set: 2, weight: 60, reps: 8 },
                { set: 3, weight: 60, reps: 8 }
            ]
        },

        "High to Low Cable Flyes": {
            repTarget: "12 - 15",
            setTarget: "1 - 2",
            sets: [
                { set: 1, weight: 17.5, reps: 12 },
                { set: 2, weight: 17.5, reps: 12 },
                { set: 3, weight: 17.5, reps: 12 }
            ]
        },

        "Pec Dec Machine": {
            repTarget: "12 - 15",
            setTarget: "1 - 3",
            sets: [
                { set: 1, weight: 40, reps: 12 },
                { set: 2, weight: 40, reps: 12 },
                { set: 3, weight: 40, reps: 12 }
            ]
        },

        "Abdominal Crunch Machine": {
            repTarget: "12 - 16",
            setTarget: "1 - 3",
            sets: [
                { set: 1, weight: 30, reps: 12 },
                { set: 2, weight: 30, reps: 12 },
                { set: 3, weight: 30, reps: 12 }
            ]
        },
    },

    Armar: {
        "Barbell Curl": {
            repTarget: "6 - 8",
            setTarget: "3 - 4",
            sets: [
                { set: 1, weight: 45, reps: 8 },
                { set: 2, weight: 45, reps: 8 },
                { set: 3, weight: 45, reps: 6 },
                { set: 4, weight: 45, reps: 6 }
            ]
        },

        "Standing French Press ( Barbell )": {
            repTarget: "6 - 10",
            setTarget: "3 - 4",
            sets: [
                { set: 1, weight: 42.5, reps: 10 },
                { set: 2, weight: 42.5, reps: 10 },
                { set: 3, weight: 42.5, reps: 7 },
                { set: 4, weight: 42.5, reps: 6 }
            ]
        },

        "Hammer Curls ( Dumbells )": {
            repTarget: "8 - 12",
            setTarget: "1 - 3",
            sets: [
                { set: 1, weight: 20, reps: 12 },
                { set: 2, weight: 20, reps: 9 },
                { set: 3, weight: 20, reps: 8 }
            ]
        },

        "Bench Triceps Push ( Barbell )": {
            repTarget: "8 - 12",
            setTarget: "1 - 3",
            sets: [
                { set: 1, weight: 45, reps: 8 },
                { set: 2, weight: 45, reps: 8 },
                { set: 3, weight: 45, reps: 8 }
            ]
        },

        "Hanging Leg Raises": {
            repTarget: "8 - 12",
            setTarget: "1 - 3",
            sets: [
                { set: 1, weight: 1.25, reps: 12 },
                { set: 2, weight: 1.25, reps: 12 },
                { set: 3, weight: 1.25, reps: 12 }
            ]
        },
    },

    Ben: {
        "Squat ( Barbell )": {
            repTarget: "4 - 6",
            setTarget: "1 - 3",
            sets: [
                { set: 1, weight: 105, reps: 6 },
                { set: 2, weight: 105, reps: 5 },
                { set: 3, weight: 105, reps: 4 }
            ]
        },

        "Leg Press": {
            repTarget: "10 - 12",
            setTarget: "1 - 3",
            sets: [
                { set: 1, weight: 45, reps: 12 },
                { set: 2, weight: 45, reps: 11 },
                { set: 3, weight: 45, reps: 10 }
            ]
        },

        "Hamstring Curls": {
            repTarget: "8 - 10",
            setTarget: "1 - 3",
            sets: [
                { set: 1, weight: 32.5, reps: 12 },
                { set: 2, weight: 32.5, reps: 12 },
                { set: 3, weight: 32.5, reps: 10 }
            ]
        },

        "Romanian Deadlift ( Barbell )": {
            repTarget: "6 - 8",
            setTarget: "1 - 3",
            sets: [
                { set: 1, weight: 60, reps: 8 },
                { set: 2, weight: 60, reps: 8 },
                { set: 3, weight: 60, reps: 7 }
            ]
        },

        "Calf Raises": {
            repTarget: "10 - 15",
            setTarget: "1 - 3",
            sets: [
                { set: 1, weight: 20, reps: 15 },
                { set: 2, weight: 20, reps: 15 },
                { set: 3, weight: 20, reps: 15 }
            ]
        },

        "Neck Extensions": {
            repTarget: "15 - 25",
            setTarget: "1 - 3",
            sets: [
                { set: 1, weight: 1.25, reps: 22 },
                { set: 2, weight: 1.25, reps: 16 },
                { set: 3, weight: 1.25, reps: 15 }
            ]
        }
    },

    Ben_Gym: {
        "Squat ( Barbell )": {
            repTarget: "4 - 6",
            setTarget: "1 - 3",
            sets: [
                { set: 1, weight: 105, reps: 6 },
                { set: 2, weight: 105, reps: 5 },
                { set: 3, weight: 105, reps: 4 }
            ]
        },

        "Leg Press Machine": {
            repTarget: "10 - 12",
            setTarget: "1 - 3",
            sets: [
                { set: 1, weight: 80, reps: 10 },
                { set: 2, weight: 80, reps: 10 },
                { set: 3, weight: 80, reps: 10 }
            ]
        },

        "Laying Hamstring Curls": {
            repTarget: "10 - 12",
            setTarget: "1 - 3",
            sets: [
                { set: 1, weight: 35, reps: 10 },
                { set: 2, weight: 35, reps: 10 },
                { set: 3, weight: 35, reps: 10 }
            ]
        },

        "Leg Extensions Machine": {
            repTarget: "12 - 15",
            setTarget: "1 - 3",
            sets: [
                { set: 1, weight: 50, reps: 12 },
                { set: 2, weight: 50, reps: 12 },
                { set: 3, weight: 50, reps: 12 }
            ]
        },

        "Standing Calf Raise Machine": {
            repTarget: "12 - 20",
            setTarget: "1 - 3",
            sets: [
                { set: 1, weight: 40, reps: 12 },
                { set: 2, weight: 40, reps: 12 },
                { set: 3, weight: 40, reps: 12 }
            ]
        },

        "Neck Extensions": {
            repTarget: "15 - 25",
            setTarget: "1 - 3",
            sets: [
                { set: 1, weight: 1.25, reps: 22 },
                { set: 2, weight: 1.25, reps: 16 },
                { set: 3, weight: 1.25, reps: 15 }
            ]
        }
    },
    Axlar: {
        "Shoulder Press ( Barbell )": {
            repTarget: "4 - 8",
            setTarget: "1 - 4",
            sets: [
                { set: 1, weight: 42.5, reps: 8 },
                { set: 2, weight: 42.5, reps: 7 },
                { set: 3, weight: 42.5, reps: 4 },
                { set: 4, weight: 42.5, reps: 4 }
            ]
        },

        "Lateral Raises": {
            repTarget: "12 - 20",
            setTarget: "1 - 4",
            sets: [
                { set: 1, weight: 10, reps: 20 },
                { set: 2, weight: 10, reps: 20 },
                { set: 3, weight: 10, reps: 20 },
                { set: 4, weight: 10, reps: 19 }
            ]
        },

        "Reverse Flyes": {
            repTarget: "15 - 25",
            setTarget: "1 - 3",
            sets: [
                { set: 1, weight: 5, reps: 18 },
                { set: 2, weight: 5, reps: 15 },
                { set: 3, weight: 5, reps: 15 }
            ]
        },

        "Shrugs ( Barbell )": {
            repTarget: "12 - 20",
            setTarget: "1 - 3",
            sets: [
                { set: 1, weight: 62.5, reps: 16 },
                { set: 2, weight: 62.5, reps: 12 },
                { set: 3, weight: 62.5, reps: 12 }
            ]
        },

        "Side Plank": {
            repTarget: "10 - 14",
            setTarget: "1 - 3",
            sets: [
                { set: 1, weight: "BW", reps: "32 sek" },
                { set: 2, weight: "BW", reps: "31 sek" },
                { set: 3, weight: "BW", reps: "31 sek" }
            ]
        },
    },

    Kondition: {},

};

tabButtons.forEach(button => {
    button.addEventListener("click", function () {
        tabButtons.forEach(btn => btn.classList.remove("active"));
        this.classList.add("active");

        activeWorkout = this.dataset.workout;
        activeExercise = null;

        renderPage();
    });
});

backBtn.addEventListener("click", function () {
    activeExercise = null;
    renderPage();
});

completeWorkoutBtn.addEventListener("click", function () {
    if (activeWorkout === "Alla") {
        return;
    }

    workoutCount[activeWorkout]++;

    saveWorkoutCount();
    updateStats();

    completeWorkoutBtn.textContent = `${activeWorkout}pass klart`;
    completeWorkoutBtn.classList.add("done");

    setTimeout(() => {
        completeWorkoutBtn.textContent = "Markera pass klart";
        completeWorkoutBtn.classList.remove("done");
    }, 1200);
});

function renderPage() {
    updateCompleteWorkoutButton();

    if (activeWorkout === "Alla") {
        renderAllView();
        updateStats();
        return;
    }

    workoutPanel.classList.remove("hidden");

    if (activeWorkout === "Kondition") {
        renderConditionView();
        updateStats();
        return;
    }

    if (activeExercise) {
        renderExerciseDetail();
        updateStats();
        return;
    }

    renderWorkoutView();
    updateStats();
}

function renderAllView() {
    workoutPanel.classList.add("hidden");
    backBtn.classList.add("hidden");
    contentArea.innerHTML = "";
}

function renderWorkoutView() {
    backBtn.classList.add("hidden");
    sectionTitle.textContent = `${activeWorkout.replaceAll("_", " ")} - färdiga övningar`;

    const workout = workoutTemplates[activeWorkout];

    if (!workout || Object.keys(workout).length === 0) {
        contentArea.innerHTML = `
            <p class="empty">
                Inga färdiga övningar tillagda för ${activeWorkout} ännu.
            </p>
        `;
        return;
    }

    contentArea.innerHTML = "";

    const grid = document.createElement("div");
    grid.classList.add("exercise-grid");

    Object.keys(workout).forEach(exerciseName => {

        const card = document.createElement("article");
        card.classList.add("exercise-card");

        // Hämta övningens samtliga set
        const sets = workout[exerciseName].sets;

        // Kontrollera om alla set är genomförda
        const allSetsCompleted =
            sets.length > 0 &&
            sets.every(setData => {

                const setId =
                    `${activeWorkout}-${exerciseName}-set-${setData.set}`;

                return completedSets[setId] === true;

            });

        // Gör hela kortet grönt om alla set är klara
        if (allSetsCompleted) {
            card.classList.add("exercise-completed");
        }

        card.innerHTML = `
        <h3>${exerciseName}</h3>
        <p>
            ${allSetsCompleted
                ? "✓ Alla set genomförda"
                : "Klicka för att öppna set, vikt och reps."}
        </p>
    `;

        card.addEventListener("click", function () {
            activeExercise = exerciseName;
            renderPage();
        });

        grid.appendChild(card);

    });

    contentArea.appendChild(grid);
}

function renderConditionView() {
    backBtn.classList.add("hidden");
    sectionTitle.textContent = "Kondition - 5 km";

    contentArea.innerHTML = `

        <div class="running-card">
            <div class="running-form">

                <div>
                    <label>Träningstyp</label>
                    <select id="runningType">
                        <option value="Löpning">Löpning</option>
                        <option value="Intervall">Intervall</option>
                    </select>
                </div>

                <div>
                    <label>Område</label>
                    <select id="runningLocation">
                        <option value="Enköping">Enköping</option>
                        <option value="Bålsta">Bålsta</option>
                        <option value="Sala">Sala</option>
                    </select>
                </div>

                <div>
                    <label>Distans</label>
                    <input type="text" value="5 km" disabled>
                </div>

                <div>
                    <label>Tid</label>
                    <input
                        type="text"
                        id="runningTime"
                        placeholder="Ex: 33:58"
                    >
                </div>

                <div>
                    <label>Datum</label>
                    <input
                        type="date"
                        id="runningDate"
                        value="${getTodayDateKey()}"
                    >
                </div>

                <button id="saveRunningBtn" type="button">
                    Spara löpning
                </button>
            </div>

            <div id="runningHistory" class="running-history"></div>
        </div>
    `;

    const runningType = document.getElementById("runningType");
    const saveRunningBtn = document.getElementById("saveRunningBtn");

    runningType.addEventListener("change", function () {
        saveRunningBtn.textContent =
            this.value === "Intervall"
                ? "Spara intervallpass"
                : "Spara löpning";
    });

    saveRunningBtn.addEventListener("click", saveRunningSession);

    renderRunningHistory();
}

function renderExerciseDetail() {
    backBtn.classList.remove("hidden");
    sectionTitle.textContent = activeExercise;

    const exerciseData = workoutTemplates[activeWorkout][activeExercise];
    const sets = exerciseData.sets;
    const notesKey = JSON.stringify([activeWorkout, activeExercise]);

    contentArea.innerHTML = "";

    const targetBox = document.createElement("div");
    targetBox.classList.add("target-box");

    targetBox.innerHTML = `
    <div>
        <span>Set target</span>
        <strong>${exerciseData.setTarget}</strong>
    </div>

        <div>
        <span>Rep target</span>
        <strong>${exerciseData.repTarget}</strong>
    </div>
`;

    contentArea.appendChild(targetBox);

    const list = document.createElement("div");
    list.classList.add("set-list");

    sets.forEach(setData => {
        const setId = `${activeWorkout}-${activeExercise}-set-${setData.set}`;
        const isDone = completedSets[setId];

        const card = document.createElement("article");
        card.classList.add("set-card");

        card.innerHTML = `
            <div class="set-number">Set ${setData.set}</div>

<div>
    <strong>
        ${setData.weight === "BW"
                ? "BW"
                : `${setData.weight.toString().replace(".", ",")} kg`}
    </strong>

    <p>
        ${setData.weight === "BW"
                ? "Kroppsvikt"
                : "Vikt"}
    </p>
</div>

            <div>
                <strong>${setData.reps}</strong>
                <p>Reps</p>
            </div>

            <button class="done-btn ${isDone ? "done" : ""}" data-set-id="${setId}">
                ${isDone ? "Klar" : "Markera klar"}
            </button>
        `;

        list.appendChild(card);
    });

    contentArea.appendChild(list);

    document.querySelectorAll(".done-btn").forEach(button => {
        button.addEventListener("click", function () {
            const setId = this.dataset.setId;

            completedSets[setId] = !completedSets[setId];

            if (!completedSets[setId]) {
                delete completedSets[setId];
            }

            saveCompletedSets();
            renderPage();
        });
    });

    // ========================================
    // NOTES – INDIVIDUELLA ÖVNINGSANTECKNINGAR
    // ========================================

    const notesSection = document.createElement("section");
    notesSection.className = "notes-section";

    notesSection.innerHTML = `
    <div class="notes-header">
        <h2>Notes</h2>
        <span class="notes-status">Sparas automatiskt</span>
    </div>

    <textarea
        class="notes-textarea"
        placeholder="Skriv anteckningar om denna övning..."
        aria-label="Anteckningar för ${activeExercise}"
    ></textarea>
`;

    const notesTextarea = notesSection.querySelector(".notes-textarea");
    const notesStatus = notesSection.querySelector(".notes-status");

    // Hämta anteckningar för den aktuella övningen
    notesTextarea.value = exerciseNotes[notesKey] || "";

    let notesSaveTimeout;

    notesTextarea.addEventListener("input", () => {
        notesStatus.textContent = "Skriver...";

        clearTimeout(notesSaveTimeout);

        notesSaveTimeout = setTimeout(async () => {
            exerciseNotes[notesKey] = notesTextarea.value;

            notesStatus.textContent = "Sparar...";

            const saved = await saveToSupabase();

            notesStatus.textContent = saved
                ? "✓ Sparat"
                : "Kunde inte spara";
        }, 500);
    });

    // Visa Notes under övningens innehåll
    contentArea.appendChild(notesSection);
}

function updateStats() {

    // KONDITION
    if (activeWorkout === "Kondition") {

        const bestRun = getBestRunningTime("Löpning");
        const bestInterval = getBestRunningTime("Intervall");

        intervalStatCard.classList.remove("hidden");

        personalBest.textContent = bestRun || "Ingen tid";
        personalBestLabel.textContent = "Löpning - Personbästa";

        intervalBest.textContent = bestInterval || "Ingen tid";
        intervalBestLabel.textContent = "Intervall - Personbästa";

        completedWorkouts.textContent = workoutCount.Kondition || 0;
        completedWorkoutsLabel.textContent = "Pass gjorda";

        return;
    }

    // STYRKETRÄNING
    intervalStatCard.classList.add("hidden");

    let bestWeight = 0;
    let bestExercise = "";

    // Bestäm vilka träningskategorier som ska kontrolleras
    const workoutsToCheck =
        activeWorkout === "Alla"
            ? ["Rygg", "Bröst", "Ben", "Axlar", "Armar"]
            : [activeWorkout];

    workoutsToCheck.forEach(workoutName => {

        const workout = workoutTemplates[workoutName];

        if (!workout) return;

        Object.entries(workout).forEach(([exerciseName, exerciseData]) => {

            exerciseData.sets.forEach(setData => {

                if (typeof setData.weight !== "number") return;

                if (setData.weight > bestWeight) {

                    bestWeight = setData.weight;
                    bestExercise = exerciseName;

                }

            });

        });

    });

    // Visa personbästa
    personalBest.textContent = bestWeight > 0
        ? `${bestWeight.toString().replace(".", ",")} kg`
        : "Inget rekord";

    personalBestLabel.textContent = bestExercise
        ? `${bestExercise} - Personbästa`
        : "Personbästa";

    // ANTAL GENOMFÖRDA PASS
    completedWorkoutsLabel.textContent = "Pass gjorda";

    if (activeWorkout === "Alla") {

        const totalPasses =
            (workoutCount.Rygg || 0) +
            (workoutCount.Ben || 0) +
            (workoutCount.Bröst || 0) +
            (workoutCount.Axlar || 0) +
            (workoutCount.Armar || 0) +
            (workoutCount.Kondition || 0);

        completedWorkouts.textContent = totalPasses;

    } else {

        completedWorkouts.textContent =
            workoutCount[activeWorkout] || 0;

    }

}

function findSetById(id) {
    for (const workoutName in workoutTemplates) {
        const workout = workoutTemplates[workoutName];

        for (const exerciseName in workout) {
            const sets = workout[exerciseName].sets;

            for (const setData of sets) {
                const currentId = `${workoutName}-${exerciseName}-set-${setData.set}`;

                if (currentId === id) {
                    return setData;
                }
            }
        }
    }

    return null;
}

function saveCompletedSets() {
    localStorage.setItem("completedSets", JSON.stringify(completedSets));
    saveToSupabase();
}

function saveWorkoutCount() {
    localStorage.setItem("workoutCount", JSON.stringify(workoutCount));
    saveToSupabase();
}

function saveRunningSessions() {
    localStorage.setItem(
        "runningSessions",
        JSON.stringify(runningSessions)
    );

    saveToSupabase();
}

function deleteRunningSession(sessionId) {

    if (!confirm("Vill du ta bort detta löppass?")) {
        return;
    }

    runningSessions = runningSessions.filter(
        session => session.id !== sessionId
    );

    if (workoutCount.Kondition > 0) {
        workoutCount.Kondition--;
    }

    localStorage.setItem(
        "workoutCount",
        JSON.stringify(workoutCount)
    );

    saveRunningSessions();

    renderPage();
}

window.deleteRunningSession = deleteRunningSession;

function updateCompleteWorkoutButton() {
    if (activeWorkout === "Alla" || activeWorkout === "Kondition") {
        completeWorkoutBtn.classList.add("hidden");
        return;
    }

    completeWorkoutBtn.classList.remove("hidden");
    completeWorkoutBtn.textContent = `Markera ${activeWorkout.replaceAll("_", " ").toLowerCase()}pass klart`;
}

function saveRunningSession() {
    const typeElement = document.getElementById("runningType");
    const locationElement = document.getElementById("runningLocation");
    const timeElement = document.getElementById("runningTime");
    const dateElement = document.getElementById("runningDate");

    if (
        !typeElement ||
        !locationElement ||
        !timeElement ||
        !dateElement
    ) {
        console.error("Konditionsformulärets fält kunde inte hittas.");
        return;
    }

    const type = typeElement.value;
    const location = locationElement.value;
    const time = timeElement.value.trim();
    const date = dateElement.value;

    if (!time || !date) {
        alert("Fyll i både tid och datum.");
        return;
    }

    if (!isValidRunningTime(time)) {
        alert(
            "Skriv tiden som minuter:sekunder, till exempel 33:58."
        );
        return;
    }

    const session = {
        id: Date.now(),
        type,
        location,
        distance: "5 km",
        time,
        date
    };

    runningSessions.unshift(session);

    saveRunningSessions();

    // Uppdatera konditionssidan direkt.
    renderConditionView();
    updateStats();
}

function renderRunningHistory() {

    const runningHistory = document.getElementById("runningHistory");

    if (!runningHistory) {
        return;
    }

    if (runningSessions.length === 0) {
        runningHistory.innerHTML = `
            <p class="empty">Inga löppass sparade ännu.</p>
        `;
        return;
    }

    runningHistory.innerHTML = "";

    runningSessions.forEach(session => {
        const item = document.createElement("div");
        item.classList.add("running-item");

        item.innerHTML = `
<div>
    <strong>${session.type || "Löpning"}</strong>
    <p>${session.location} • ${session.date}</p>
</div>

    <div class="running-actions">
        <div>
            <strong>${session.time}</strong>
            <p>${session.distance}</p>
        </div>

        <button class="delete-run-btn"
            onclick="deleteRunningSession(${session.id})">
            Ta bort
        </button>
    </div>
`;

        runningHistory.appendChild(item);
    });
}

function getTodayDateKey() {
    const today = new Date();
    return today.toISOString().split("T")[0];
}

function getLatestRunningTime(trainingType) {
    const matchingSessions = runningSessions.filter(session => {
        const sessionType = session.type || "Löpning";

        return sessionType === trainingType;
    });

    if (matchingSessions.length === 0) {
        return null;
    }

    return matchingSessions[0].time;
}

function getBestRunningTime(trainingType) {
    const matchingSessions = runningSessions.filter(session => {
        const sessionType = session.type || "Löpning";
        return sessionType === trainingType;
    });

    if (matchingSessions.length === 0) {
        return null;
    }

    return matchingSessions
        .map(session => session.time)
        .sort((a, b) => {
            return convertTimeToSeconds(a) - convertTimeToSeconds(b);
        })[0];
}

function isValidRunningTime(time) {
    const timePattern = /^\d{1,3}:[0-5]\d$/;

    if (!timePattern.test(time)) {
        return false;
    }

    return convertTimeToSeconds(time) > 0;
}

function convertTimeToSeconds(time) {
    const parts = time.split(":").map(Number);

    if (parts.length === 2) {
        return parts[0] * 60 + parts[1];
    }

    if (parts.length === 3) {
        return parts[0] * 3600 + parts[1] * 60 + parts[2];
    }

    return 999999;
}

// HÄMTA TRÄNINGSDATA FRÅN SUPABASE

async function loadFromSupabase() {

    const { data: { user }, error: userError } =
        await supabaseClient.auth.getUser();

    if (userError || !user) {
        console.error("Kunde inte identifiera användaren:", userError);
        return false;
    }

    const { data, error } = await supabaseClient
        .from("workout_data")
        .select("completed_sets, workout_count, running_sessions, exercise_notes")
        .eq("user_id", user.id)
        .maybeSingle();

    if (error) {
        console.error("Kunde inte hämta träningsdata:", error);
        return false;
    }

    // Finns ingen data i Supabase ännu?
    if (!data) {
        console.log("Ingen träningsdata finns i Supabase ännu.");
        return true;
    }

    // Uppdatera våra JavaScript-variabler
    completedSets = data.completed_sets || {};
    workoutCount = data.workout_count || {};
    runningSessions = data.running_sessions || [];
    exerciseNotes = data.exercise_notes || {};

    // Spara även lokalt som en extra kopia
    localStorage.setItem(
        "completedSets",
        JSON.stringify(completedSets)
    );

    localStorage.setItem(
        "workoutCount",
        JSON.stringify(workoutCount)
    );

    localStorage.setItem(
        "runningSessions",
        JSON.stringify(runningSessions)
    );

    console.log("Träningsdata hämtad från Supabase!");

    return true;
}

// SPARA TRÄNINGSDATA TILL SUPABASE

async function saveToSupabase() {

    const { data: { user }, error: userError } =
        await supabaseClient.auth.getUser();

    if (userError || !user) {
        console.error("Ingen inloggad användare:", userError);
        return false;
    }

    const { error } = await supabaseClient
        .from("workout_data")
        .upsert({
            user_id: user.id,
            completed_sets: completedSets,
            workout_count: workoutCount,
            running_sessions: runningSessions,
            exercise_notes: exerciseNotes,
            updated_at: new Date().toISOString()
        }, {
            onConflict: "user_id"
        });

    if (error) {
        console.error("Kunde inte spara träningsdata:", error);
        return false;
    }

    console.log("Träningsdata sparad i Supabase!");

    return true;
}

async function initApp() {

    const loggedIn = await loginToSupabase();

    if (!loggedIn) {
        console.error("Kunde inte logga in på Supabase.");
        return;
    }

    const loaded = await loadFromSupabase();

    if (!loaded) {
        console.error("Kunde inte hämta träningsdata.");
        return;
    }

    renderPage();

    console.log("Träningsloggen är synkroniserad!");
}

initApp();
