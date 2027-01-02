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

    if (!confirmed || !ready) return;

    // Ta bort alla klarmarkeringar
    completedSets = {};
    clearWorkoutClocks();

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
let workoutHistory = [];
let ready = false;
let saveQueue = Promise.resolve(true);

let workoutTemplates = {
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

    Axlar_Gym: {
        "Shoulder Press ( Barbell )": {
            "repTarget": "4 - 8",
            "setTarget": "4",
            "sets": [
                {
                    "set": 1,
                    "weight": 42.5,
                    "reps": 8
                },
                {
                    "set": 2,
                    "weight": 42.5,
                    "reps": 7
                },
                {
                    "set": 3,
                    "weight": 42.5,
                    "reps": 4
                },
                {
                    "set": 4,
                    "weight": 42.5,
                    "reps": 4
                }
            ]
        },
        "Lateral Raise Machine": {
            "repTarget": "12 - 20",
            "setTarget": "3",
            "sets": [
                {
                    "set": 1,
                    "weight": 0,
                    "reps": 12
                },
                {
                    "set": 2,
                    "weight": 0,
                    "reps": 12
                },
                {
                    "set": 3,
                    "weight": 0,
                    "reps": 12
                }
            ]
        },
        "Reverse Pec Deck Machine": {
            "repTarget": "12 - 20",
            "setTarget": "3",
            "sets": [
                {
                    "set": 1,
                    "weight": 0,
                    "reps": 12
                },
                {
                    "set": 2,
                    "weight": 0,
                    "reps": 12
                },
                {
                    "set": 3,
                    "weight": 0,
                    "reps": 12
                }
            ]
        },
        "Single Arm Cable Lateral Raise": {
            "repTarget": "12 - 20",
            "setTarget": "2",
            "sets": [
                {
                    "set": 1,
                    "weight": 0,
                    "reps": 12
                },
                {
                    "set": 2,
                    "weight": 0,
                    "reps": 12
                }
            ]
        },
        "Shrug Machine": {
            "repTarget": "10 - 15",
            "setTarget": "3",
            "sets": [
                {
                    "set": 1,
                    "weight": 0,
                    "reps": 10
                },
                {
                    "set": 2,
                    "weight": 0,
                    "reps": 10
                },
                {
                    "set": 3,
                    "weight": 0,
                    "reps": 10
                }
            ]
        },
        "Side Plank": {
            "repTarget": "30 - 45 sek",
            "setTarget": "3",
            "sets": [
                {
                    "set": 1,
                    "weight": "BW",
                    "reps": "32 sek"
                },
                {
                    "set": 2,
                    "weight": "BW",
                    "reps": "31 sek"
                },
                {
                    "set": 3,
                    "weight": "BW",
                    "reps": "31 sek"
                }
            ]
        }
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

completeWorkoutBtn.addEventListener("click", async function () {
    if (!ready || this.disabled) return;
    const category = activeWorkout;
    const workout = workoutTemplates[category];
    if (!workout) return;
    const exercises = Object.entries(workout).map(([name, data]) => ({
        name, notes: exerciseNotes[JSON.stringify([category, name])] || "",
        sets: data.sets.filter(set => completedSets[`${category}-${name}-set-${set.set}`]).map(set => ({...set}))
    })).filter(exercise => exercise.sets.length);
    const count = exercises.reduce((n, e) => n + e.sets.length, 0);
    if (!count) return alert("Markera minst ett genomfört set först.");
    if (!confirm(`Spara ${count} genomförda set i historiken?`)) return;
    this.disabled = true;
    const oldCount = {...workoutCount};
    const oldSets = {...completedSets};
    const entry = {id: crypto.randomUUID(), date: new Date().toISOString(), category, exercises};
    workoutHistory.unshift(entry);
    workoutCount[category] = (Number(workoutCount[category]) || 0) + 1;
    Object.keys(completedSets).filter(key => key.startsWith(category + "-")).forEach(key => delete completedSets[key]);
    if (!await saveToSupabase()) {
        workoutHistory = workoutHistory.filter(item => item.id !== entry.id);
        workoutCount = oldCount;
        completedSets = oldSets;
        alert("Passet kunde inte sparas. Försök igen.");
    } else {
        delete workoutClocks[category];
        persistWorkoutClocks();
        updateWorkoutClock();
        alert("Passet sparat i historiken!");
    }
    this.disabled = false;
    renderPage();
});

function renderPage() {
    if (!ready) return;
    updateWorkoutClock();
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

    const previous = workoutHistory.filter(session => session.category === activeWorkout)
        .map(session => ({date: session.date, exercise: session.exercises.find(e => e.name === activeExercise)}))
        .filter(item => item.exercise);
    const targetBox = document.createElement("div");
    targetBox.className = "target-box";
    for (const [key, label] of [["setTarget", "Set target"], ["repTarget", "Rep target"]]) {
        const box = document.createElement("div");
        const caption = document.createElement("span");
        caption.textContent = label;
        const target = document.createElement("strong");
        target.textContent = exerciseData[key];
        box.append(caption, target);
        targetBox.append(box);
    }
    contentArea.append(targetBox);
    const list = document.createElement("div");
    list.className = "set-list";
    sets.forEach(setData => {
        const id = `${activeWorkout}-${activeExercise}-set-${setData.set}`;
        const card = document.createElement("article");
        card.className = "set-card";
        const title = document.createElement("div");
        title.className = "set-number";
        title.textContent = `Set ${setData.set}`;
        const last = previous[0]?.exercise.sets.find(set => set.set === setData.set);
        const hint = document.createElement("p");
        hint.className = "previous-set";
        hint.textContent = last
            ? `Previous: ${last.weight === "BW" ? "BW" : String(last.weight).replace(".", ",") + " kg"} × ${last.reps}`
            : "Previous: Ingen historik";
        title.append(hint);
        const weight = makeEditor("Vikt (kg / BW)", setData.weight, value => {
            const normalized = value.replace(",", ".");
            if (value.toUpperCase() === "BW") setData.weight = "BW";
            else if (/^\d+(\.\d+)?$/.test(normalized)) setData.weight = Number(normalized);
            else return false;
        });
        const reps = makeEditor("Reps / sek", setData.reps, value => {
            if (/^\d+$/.test(value) && Number(value) > 0) setData.reps = Number(value);
            else if (/^\d+\s*sek$/i.test(value)) setData.reps = value;
            else return false;
        });
        const done = document.createElement("button");
        done.className = "done-btn" + (completedSets[id] ? " done" : "");
        done.textContent = completedSets[id] ? "Klar" : "Markera klar";
        done.onclick = () => { if (completedSets[id]) delete completedSets[id]; else { completedSets[id] = true; recordWorkoutSet(activeWorkout); } saveCompletedSets(); renderPage(); };
        card.append(title, weight, reps, done);
        list.append(card);
    });
    contentArea.append(list);
    const controls = document.createElement("div");
    controls.className = "edit-controls";
    for (const [label, action] of [["+ Add Set", () => { const last = sets.at(-1); sets.push({...last, set: last.set + 1}); }], ["− Remove Set", () => { if (sets.length <= 1) return; const last = sets.at(-1); if (!confirm("Ta bort sista setet?")) return; delete completedSets[`${activeWorkout}-${activeExercise}-set-${last.set}`]; sets.pop(); }]]) {
        const button = document.createElement("button"); button.className = "secondary-btn"; button.textContent = label;
        button.onclick = () => { action(); saveToSupabase(); renderPage(); }; controls.append(button);
    }
    contentArea.append(controls);
    const history = document.createElement("section"); history.className = "notes-section";
    const heading = document.createElement("h2"); heading.textContent = "Exercise History"; history.append(heading);
    if (!previous.length) history.append("Ingen registrerad historik ännu.");
    previous.forEach(item => appendHistory(history, item.date, [item.exercise]));
    contentArea.append(history);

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
        exerciseNotes[notesKey] = notesTextarea.value;
        notesStatus.textContent = "Skriver...";

        clearTimeout(notesSaveTimeout);

        notesSaveTimeout = setTimeout(async () => {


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
            ? Object.keys(workoutTemplates)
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

        const totalPasses = Object.values(workoutCount).reduce((sum, n) => sum + (Number(n) || 0), 0);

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

    if (!Object.keys(workoutTemplates[activeWorkout] || {}).length) { completeWorkoutBtn.classList.add("hidden"); return; }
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

    workoutClockStorageKey = "workoutClock.v1." + user.id;
    try { workoutClocks = JSON.parse(localStorage.getItem(workoutClockStorageKey)) || {}; } catch { workoutClocks = {}; }

    const { data, error } = await supabaseClient
        .from("workout_data")
        .select("completed_sets, workout_count, running_sessions, exercise_notes, workout_templates, workout_history")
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
    // Keep exercise names and targets defined by the original program.
    // Restore only the editable sets from Supabase.
    for (const [category, exercises] of Object.entries(workoutTemplates)) {
        for (const [name, exercise] of Object.entries(exercises)) {
            const saved = data.workout_templates?.[category]?.[name];
            if (Array.isArray(saved?.sets) && saved.sets.length > 0) {
                exercise.sets = saved.sets;
            }
        }
    }
    workoutHistory = data.workout_history || [];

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

function saveToSupabase() {
    if (!ready) return Promise.resolve(false);
    const snapshot = JSON.parse(JSON.stringify({completed_sets: completedSets, workout_count: workoutCount, running_sessions: runningSessions, exercise_notes: exerciseNotes, workout_templates: workoutTemplates, workout_history: workoutHistory}));
    saveQueue = saveQueue.catch(() => false).then(() => persistSnapshot(snapshot)).catch(error => { console.error(error); return false; });
    saveQueue.then(ok => { document.getElementById("syncStatus").textContent = ok ? "✓ Sparat i Supabase" : "Kunde inte spara – försök igen"; });
    return saveQueue;
}
async function persistSnapshot(snapshot) {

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
            ...snapshot,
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

    ready = true;
    document.getElementById("syncStatus").textContent = "✓ Synkroniserad";
    renderPage();

    console.log("Träningsloggen är synkroniserad!");
}

function makeEditor(label, initial, apply) {
    const wrapper = document.createElement("label"); wrapper.className = "workout-editor";
    const caption = document.createElement("span"); caption.textContent = label;
    const input = document.createElement("input"); input.value = initial;
    let last = String(initial);
    input.addEventListener("change", () => {
        const value = input.value.trim();
        if (!value || apply(value) === false) { input.value = last; alert("Ogiltigt värde."); return; }
        last = value; saveToSupabase(); updateStats();
    });
    wrapper.append(caption, input); return wrapper;
}
function appendHistory(parent, date, exercises) {
    const details = document.createElement("details"); details.className = "history-entry";
    const summary = document.createElement("summary"); summary.textContent = new Date(date).toLocaleString("sv-SE") + " · " + exercises.reduce((n,e) => n+e.sets.length,0) + " set"; details.append(summary);
    exercises.forEach(e => {
        const h = document.createElement("h3"); h.textContent = e.name; details.append(h);
        e.sets.forEach(set => { const p = document.createElement("p"); p.textContent = `Set ${set.set}: ${set.weight} × ${set.reps}`; details.append(p); });
        if (e.notes) { const p = document.createElement("p"); p.textContent = e.notes; details.append(p); }
    }); parent.append(details);
}
const historyButton = document.createElement("button"); historyButton.className = "secondary-btn"; historyButton.textContent = "Workout History";
settingsMenu.prepend(historyButton);
historyButton.onclick = () => {
    if (!ready) return;
    settingsMenu.classList.add("hidden"); workoutPanel.classList.remove("hidden"); completeWorkoutBtn.classList.add("hidden"); backBtn.classList.remove("hidden"); sectionTitle.textContent = "Workout History"; contentArea.replaceChildren();
    if (!workoutHistory.length) contentArea.append("Ingen registrerad historik ännu.");
    workoutHistory.forEach(session => { const h = document.createElement("h3"); h.textContent = session.category.replaceAll("_", " "); contentArea.append(h); appendHistory(contentArea, session.date, session.exercises); });
};
const syncStatus = document.createElement("p"); syncStatus.id = "syncStatus"; syncStatus.textContent = "Ansluter till Supabase…"; document.querySelector(".hero").append(syncStatus);
// WORKOUT CLOCK — device-local timestamps, independent of Supabase data.
let workoutClocks = {};
let workoutClockStorageKey = null;
function persistWorkoutClocks() {
    if (!workoutClockStorageKey) return;
    try { localStorage.setItem(workoutClockStorageKey, JSON.stringify(workoutClocks)); } catch (error) { console.warn("Kunde inte spara klockan:", error); }
}
function clearWorkoutClocks() {
    workoutClocks = {};
    persistWorkoutClocks();
    updateWorkoutClock();
}
function recordWorkoutSet(category) {
    const now = Date.now();
    const previous = workoutClocks[category];
    workoutClocks[category] = { start: previous?.start ?? null, rest: now };
    persistWorkoutClocks();
    updateWorkoutClock();
}
function clockElapsed(timestamp, hours) {
    if (!Number.isFinite(timestamp)) return hours ? "00:00:00" : "00:00";
    const seconds = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));
    const pad = n => String(n).padStart(2, "0");
    return hours ? `${pad(Math.floor(seconds / 3600))}:${pad(Math.floor(seconds / 60) % 60)}:${pad(seconds % 60)}` : `${pad(Math.floor(seconds / 60))}:${pad(seconds % 60)}`;
}
const clockBar = document.createElement("div");
clockBar.className = "workout-clock-bar";
clockBar.innerHTML = `<div class="workout-clock-details"><span>Workout <strong id="workoutClockDuration">00:00:00</strong></span><span>Rest <strong id="workoutClockRest">00:00</strong></span><button type="button" class="workout-clock-start">Start Workout</button></div>`;
document.querySelector(".app").prepend(clockBar);
const clockStart = clockBar.querySelector(".workout-clock-start");
function canStartWorkout() {
    return ready && activeWorkout !== "Alla" && activeWorkout !== "Kondition" && Object.keys(workoutTemplates[activeWorkout] || {}).length > 0;
}
clockStart.addEventListener("click", () => {
    if (!canStartWorkout() || Number.isFinite(workoutClocks[activeWorkout]?.start)) return;
    workoutClocks[activeWorkout] = { start: Date.now(), rest: null };
    persistWorkoutClocks();
    updateWorkoutClock();
});
function updateWorkoutClock() {
    const state = workoutClocks[activeWorkout];
    const running = Number.isFinite(state?.start);
    clockStart.disabled = !canStartWorkout() || running;
    clockStart.textContent = running ? "Workout running" : "Start Workout";
    clockStart.title = canStartWorkout() ? "" : "Välj ett styrkepass först";
    clockBar.querySelector("#workoutClockDuration").textContent = clockElapsed(state?.start, true);
    clockBar.querySelector("#workoutClockRest").textContent = clockElapsed(state?.rest, false);
}
updateWorkoutClock();
setInterval(updateWorkoutClock, 1000);
document.addEventListener("visibilitychange", updateWorkoutClock);
initApp();
