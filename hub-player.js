(() => {
    const PLAYLIST = [
        { name: "Home", url: "Home-Sweet-Home.mp3" },
        { name: "Outlast Vibe", url: "Outlast_Vibe.mp3" },
        { name: "Trials", url: "Outlast.mp3" }
    ];

    const STORAGE_KEY = "psh_audio_state_v1";

    let saved = {};
    try {
        saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    } catch (_) {}

    let currentTrackIndex = Number.isInteger(saved.trackIndex) && PLAYLIST[saved.trackIndex]
        ? saved.trackIndex
        : 0;
    let volume = typeof saved.volume === "number" ? saved.volume : 0.3;

    const audio = new Audio();
    audio.loop = true;
    audio.volume = volume;
    audio.src = PLAYLIST[currentTrackIndex].url;
    if (typeof saved.currentTime === "number" && saved.currentTime > 0) {
        audio.currentTime = saved.currentTime;
    }

    function saveState() {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify({
                trackIndex: currentTrackIndex,
                volume: audio.volume,
                currentTime: audio.currentTime,
                wasPlaying: !audio.paused
            }));
        } catch (_) {}
    }

    setInterval(() => {
        if (!audio.paused) saveState();
    }, 1500);
    window.addEventListener("beforeunload", saveState);

    function createTrayPlayer() {
        if (document.getElementById("murkoff-tray-player")) return;

        const tray = document.createElement("div");
        tray.id = "murkoff-tray-player";
        tray.className = [
            "fixed bottom-4 left-4 z-50",
            "bg-[#0c0c14]/90 backdrop-blur-md",
            "border border-[#9146FF]/50 rounded-xl px-3 py-2",
            "shadow-lg shadow-[#9146FF]/25",
            "flex items-center gap-2.5 font-mono text-xs text-slate-200",
            "transition-all duration-300"
        ].join(" ");

        tray.innerHTML = `
            <span id="tray-dot" class="w-2 h-2 rounded-full bg-gray-600 shrink-0"></span>
            <div class="flex flex-col min-w-[95px] max-w-[130px]">
                <span class="text-[9px] uppercase tracking-wider text-slate-400 leading-none">Аудио-трей</span>
                <span id="tray-title" class="text-xs font-bold text-[#9146FF] truncate mt-0.5">Сигнал откл.</span>
            </div>
            <button id="tray-play-btn" type="button" title="Пуск / Пауза"
                class="w-7 h-7 rounded-lg bg-[#050508] border border-[#9146FF]/60 text-[#9146FF] hover:bg-[#9146FF] hover:text-white flex items-center justify-center transition-all active:scale-95">
                ▶
            </button>
            <button id="tray-next-btn" type="button" title="Следующий трек"
                class="w-7 h-7 rounded-lg bg-[#050508] border border-[#9146FF]/60 text-[#9146FF] hover:bg-[#9146FF] hover:text-white flex items-center justify-center transition-all active:scale-95">
                ⏭
            </button>
            <input id="tray-volume" type="range" min="0" max="1" step="0.05" value="${volume}" title="Громкость"
                class="w-14 h-1 bg-[#050508] rounded-lg appearance-none cursor-pointer accent-[#9146FF] hidden sm:block">
        `;

        document.body.appendChild(tray);

        document.getElementById("tray-play-btn").addEventListener("click", window.togglePlay);
        document.getElementById("tray-next-btn").addEventListener("click", window.nextTrack);
        document.getElementById("tray-volume").addEventListener("input", (e) => {
            window.changeVolume(e.target.value);
        });
    }

    function syncUI() {
        const isPlaying = !audio.paused;
        const trackName = PLAYLIST[currentTrackIndex].name;

        const playBtn = document.getElementById("play-btn");
        const playerDot = document.getElementById("player-dot");
        const trackTitle = document.getElementById("track-title");
        const volumeControl = document.getElementById("volume-control");

        if (playBtn) playBtn.innerText = isPlaying ? "⏸ СТОП" : "▶ ПУСК";
        if (volumeControl) volumeControl.value = audio.volume;
        if (trackTitle) {
            trackTitle.innerText = isPlaying ? trackName : (audio.currentTime > 0 ? "На паузе" : "Сигнал отключен");
        }
        if (playerDot) {
            if (isPlaying) {
                playerDot.classList.remove("bg-gray-600");
                playerDot.classList.add("bg-cyber-green", "shadow-cyber-green", "animate-pulse-dot");
            } else {
                playerDot.classList.remove("bg-cyber-green", "shadow-cyber-green", "animate-pulse-dot");
                playerDot.classList.add("bg-gray-600");
            }
        }

        const tray = document.getElementById("murkoff-tray-player");
        const trayBtn = document.getElementById("tray-play-btn");
        const trayDot = document.getElementById("tray-dot");
        const trayTitle = document.getElementById("tray-title");
        const trayVol = document.getElementById("tray-volume");

        if (tray) {
            const hasSidebarPlayer = Boolean(document.getElementById("play-btn"));
            tray.style.opacity = (!hasSidebarPlayer || isPlaying) ? "1" : "0.75";
        }
        if (trayBtn) trayBtn.innerText = isPlaying ? "⏸" : "▶";
        if (trayTitle) trayTitle.innerText = isPlaying ? trackName : "На паузе";
        if (trayVol) trayVol.value = audio.volume;
        if (trayDot) {
            if (isPlaying) {
                trayDot.classList.remove("bg-gray-600");
                trayDot.classList.add("bg-[#00ff66]", "animate-pulse-dot");
            } else {
                trayDot.classList.remove("bg-[#00ff66]", "animate-pulse-dot");
                trayDot.classList.add("bg-gray-600");
            }
        }
    }

    window.changeVolume = function (val) {
        audio.volume = parseFloat(val);
        syncUI();
        saveState();
    };

    window.togglePlay = function () {
        if (audio.paused) {
            audio.play().then(() => {
                syncUI();
                saveState();
            }).catch(() => {
                const trackTitle = document.getElementById("track-title");
                if (trackTitle) trackTitle.innerText = "Ошибка воспроизведения";
            });
        } else {
            audio.pause();
            syncUI();
            saveState();
        }
    };

    window.nextTrack = function () {
        const wasPlaying = !audio.paused;
        currentTrackIndex = (currentTrackIndex + 1) % PLAYLIST.length;
        audio.src = PLAYLIST[currentTrackIndex].url;
        audio.currentTime = 0;
        if (wasPlaying) {
            audio.play().then(syncUI);
        } else {
            syncUI();
        }
        saveState();
    };

    async function navigateTo(url, push = true) {
        try {
            const res = await fetch(url);
            if (!res.ok) {
                window.location.href = url;
                return;
            }
            const html = await res.text();
            const doc = new DOMParser().parseFromString(html, "text/html");

            const newContent = doc.getElementById("page-content");
            const currentContent = document.getElementById("page-content");

            if (!newContent || !currentContent) {
                window.location.href = url;
                return;
            }

            currentContent.replaceWith(newContent);
            document.title = doc.title || document.title;

            if (push) {
                history.pushState({ url }, "", url);
            }

            window.scrollTo({ top: 0, behavior: "smooth" });
            syncUI();
        } catch (_) {
            window.location.href = url;
        }
    }

    document.addEventListener("click", (e) => {
        const link = e.target.closest("a[href]");
        if (!link) return;

        const href = link.getAttribute("href");
        if (
            !href ||
            href.startsWith("http") ||
            href.startsWith("#") ||
            link.target === "_blank"
        ) {
            return;
        }

        if (href.endsWith(".html")) {
            e.preventDefault();
            navigateTo(href, true);
        }
    });

    window.addEventListener("popstate", () => {
        navigateTo(window.location.pathname.split("/").pop() || "index.html", false);
    });

    createTrayPlayer();
    syncUI();
})();
