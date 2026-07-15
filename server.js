const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static(path.join(__dirname, 'public')));

const GAME_DURATION = 20 * 60; // 20 minut
let timerInterval = null;
let timeRemaining = 0; 
let isPaused = false;
let currentMode = 'IDLE'; 
let alarmActive = false;

// --- BARDZIEJ DYNAMICZNY HARMONOGRAM ---
const gameTimeline = [
    {
        triggerAt: 1195, // 19:55
        label: "Komunikat powitalny",
        action: () => {
            triggerVoice("Wykryto intruzów w systemie. Blokada drzwi aktywna. Macie dwadzieścia minut na ucieczkę.");
            triggerLog("SYSTEM: DETEKCJA OBCEGO SYGNAŁU. BLOKADA DRZWI.");
            io.emit('change-color', { color: '#020813', effect: 'none' });
        }
    },
    {
        triggerAt: 1120, // 18:40
        label: "Anomalia zasilania (Krótki błysk)",
        action: () => {
            triggerAdminLog("⚡ ANOMALIA: Krótkie przygaszenie świateł na TV.");
            io.emit('change-color', { color: '#000000', effect: 'none' });
            setTimeout(() => {
                io.emit('change-color', { color: '#020813', effect: 'none' });
            }, 800);
        }
    },
    {
        triggerAt: 1020, // 17:00
        label: "Aktywacja czerwonego światła (Tylko Admin wie)",
        action: () => {
            io.emit('change-color', { color: '#ff0000', effect: 'pulse' }); // Pulsowanie czerwienią
            triggerAdminLog("💡 ŚWIATŁO: Zmiana tła na PULSUJĄCĄ CZERWIEŃ.");
            triggerVoice("Uwaga. Zmiana parametrów oświetlenia na tryb ostrzegawczy.");
        }
    },
    {
        triggerAt: 910, // 15:10 (Na 10 sekund przed alarmem)
        label: "ODPAL DYM (Przed alarmem)",
        action: () => {
            triggerAdminLog("💨 MASZYNA DO DYMU: Odpal dym TERAZ na ok. 5-7 sekund!");
        }
    },
    {
        triggerAt: 900, // 15:00
        label: "Alarm dźwiękowy i test ciszy",
        action: () => {
            io.emit('alarm-update', true);
            io.emit('change-color', { color: '#ff0033', effect: 'strobe' }); // Szybki stroboskop
            triggerVoice("Ostrzeżenie! Wykryto przeciążenie audio. Wszyscy agenci muszą położyć się na podłodze i milczeć przez trzydzieści sekund.");
            triggerLog("CRITICAL: PRZECIĄŻENIE AUDIO. WYMAGANA CISZA.");
        }
    },
    {
        triggerAt: 865, // 14:25
        label: "Wyłączenie alarmu",
        action: () => {
            io.emit('alarm-update', false);
            io.emit('change-color', { color: '#00ffcc', effect: 'none' });
            triggerVoice("Test zakończony powodzeniem. System audio ustabilizowany.");
            triggerLog("SYSTEM: CZYSZCZENIE BUFORA.");
        }
    },
    {
        triggerAt: 610, // 10:10 (Przed Matrixem)
        label: "ODPAL DYM (Przed Matrixem)",
        action: () => {
            triggerAdminLog("💨 MASZYNA DO DYMU: Puść dym! Nadchodzi wirus Matrixa.");
        }
    },
    {
        triggerAt: 600, // 10:00
        label: "Infekcja Matrix i Blokada Głosu",
        action: () => {
            io.emit('play-effect', 'matrix');
            io.emit('change-color', { color: '#001a00', effect: 'pulse' }); // Zielone tętno
            triggerAdminLog("💡 ŚWIATŁO: Przełączono na zielone tętno (Matrix).");
            triggerVoice("Uwaga! System został zainfekowany przez wirusa. Od tej pory obowiązuje zakaz mówienia. Poruszajcie się wyłącznie za pomocą gestów.");
            triggerLog("WARNING: INFEKCJA SYSTEMU. BLOKADA GŁOSU.");
        }
    },
    {
        triggerAt: 300, // 5:00
        label: "Pomarańczowe światło ostrzegawcze",
        action: () => {
            io.emit('play-effect', 'clear');
            io.emit('change-color', { color: '#ff5500', effect: 'pulse' });
            triggerAdminLog("💡 ŚWIATŁO: Pulsujący pomarańczowy.");
            triggerVoice("Zmiana fazy systemu. Przygotować się na ostateczny restart.");
            triggerLog("SYSTEM: FAZA PRZEDRESTARTOWA.");
        }
    },
    {
        triggerAt: 190, // 3:10 (Przed finałem)
        label: "ODPAL DYM (Finałowy dym)",
        action: () => {
            triggerAdminLog("💨 MASZYNA DO DYMU: Maksymalny dym! Zaraz wybuchnie awaria!");
        }
    },
    {
        triggerAt: 180, // 3:00
        label: "Glitch i Awaria Krytyczna",
        action: () => {
            io.emit('play-effect', 'glitch');
            io.emit('alarm-update', true);
            io.emit('change-color', { color: '#4a001a', effect: 'strobe' });
            triggerAdminLog("💡 ŚWIATŁO: Czerwony stroboskop awaryjny.");
            triggerVoice("Awaria krytyczna! Trzy minuty do całkowitego zniszczenia bazy. Aby zresetować system, brat musi wziąć jednego kuzyna na barana.");
            triggerLog("ALERT: AUTODESTRUKCJA ZA 180 SEKUND.");
        }
    },
    {
        triggerAt: 0, 
        label: "Koniec Gry / Reset Systemu",
        action: () => {
            io.emit('alarm-update', false);
            io.emit('play-effect', 'clear');
            io.emit('change-color', { color: '#000000', effect: 'none' });
            clearInterval(timerInterval);
            currentMode = 'CLOCK';
            io.emit('state-update', { timeRemaining: 0, isPaused: false, currentMode, alarmActive: false, nextEvent: null });
            triggerVoice("Gratulacje agenci. Procedura restartu zakończona sukcesem. Blokada drzwi została usunięta. Jesteście wolni.");
            triggerLog("SUCCESS: SYSTEM REBOOT COMPLETE.");
        }
    }
];

function getNextEventInfo(secondsLeft) {
    if (secondsLeft <= 0) return null;
    const nextEvent = gameTimeline
        .filter(e => e.triggerAt < secondsLeft)
        .sort((a, b) => b.triggerAt - a.triggerAt)[0];

    if (nextEvent) {
        return {
            label: nextEvent.label,
            secondsToNext: secondsLeft - nextEvent.triggerAt
        };
    }
    return null;
}

function checkTimeline(secondsLeft) {
    const event = gameTimeline.find(e => e.triggerAt === secondsLeft);
    if (event) {
        console.log(`[AUTOMAT] Wykonuję: ${event.label}`);
        event.action();
    }
}

function triggerVoice(text) { io.emit('tts-speak', text); }

// Globalny log dla wszystkich (TV i Admin)
function triggerLog(message) {
    const timestamp = new Date().toLocaleTimeString();
    io.emit('new-log', { timestamp, message });
}

// Log TYLKO dla Admina (maszyna do dymu, oświetlenie)
function triggerAdminLog(message) {
    const timestamp = new Date().toLocaleTimeString();
    io.emit('admin-log', { timestamp, message });
}

io.on('connection', (socket) => {
    socket.emit('state-update', {
        timeRemaining,
        isPaused,
        currentMode,
        alarmActive,
        nextEvent: getNextEventInfo(timeRemaining)
    });

    socket.on('start-timer', () => {
        clearInterval(timerInterval);
        timeRemaining = GAME_DURATION; 
        isPaused = false;
        currentMode = 'TIMER';
        alarmActive = false;

        io.emit('state-update', { 
            timeRemaining, 
            isPaused, 
            currentMode, 
            alarmActive,
            nextEvent: getNextEventInfo(timeRemaining)
        });
        
        io.emit('change-color', { color: '#030508', effect: 'none' });
        triggerAdminLog("SYSTEM: Gra rozpoczęta.");

        timerInterval = setInterval(() => {
            if (!isPaused && timeRemaining > 0) {
                timeRemaining--;
                
                io.emit('timer-tick', {
                    timeRemaining,
                    nextEvent: getNextEventInfo(timeRemaining)
                });

                checkTimeline(timeRemaining);
            }
        }, 1000);
    });

    socket.on('pause-timer', () => {
        if (currentMode !== 'TIMER') return;
        isPaused = !isPaused;
        io.emit('state-update', { 
            timeRemaining, 
            isPaused, 
            currentMode, 
            alarmActive,
            nextEvent: getNextEventInfo(timeRemaining)
        });
    });

    socket.on('reset-timer', () => {
        clearInterval(timerInterval);
        timeRemaining = 0;
        isPaused = false;
        currentMode = 'IDLE';
        alarmActive = false;
        io.emit('state-update', { 
            timeRemaining, 
            isPaused, 
            currentMode, 
            alarmActive,
            nextEvent: null
        });
        io.emit('play-effect', 'clear');
        io.emit('change-color', { color: '#030508', effect: 'none' });
        triggerAdminLog("SYSTEM: Reset.");
    });
});

const PORT = 3000;
server.listen(PORT, () => {
    console.log(`\n🚀 AUTOMAT 2.6 (Dym & Światła) gotowy!`);
});