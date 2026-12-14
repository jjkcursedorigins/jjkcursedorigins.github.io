(function (global) {
  'use strict';

  const PROGRESS_STORAGE_KEY = 'jjk_bf_mission_progress';

  class MissionManager {
    constructor() {
      this.progress = {
        mission1Completed: false,
        mission2Unlocked: false,
        mission2Completed: false,
        mission3Unlocked: false,
        mission3Completed: false,
        mission4Unlocked: false,
        mission4Completed: false,
        mission5Unlocked: false,
        mission5Completed: false,
        mission6Completed: false,
        mission7Unlocked: false,
        mission7Completed: false,
        mission8Unlocked: false,
        mission8Completed: false
      };
      this.loadProgress();
      this.selectedChapter = 1;
      this.selectedMissionId = 'mission1';

      this.missions = [
        {
          id: 'mission1',
          chapter: 1,
          number: 1,
          title: 'MISSION 1: MAHITO',
          subtitle: 'Shibuya Incident — Soul Confrontation',
          description:
            'Face the Special Grade Cursed Spirit Mahito. Land Black Flashes and survive Self-Embodiment of Perfection.',
          allowSukuna: true,
          forcedCharacter: null,
          comingSoon: false
        },
        {
          id: 'mission2',
          chapter: 1,
          number: 2,
          title: 'MISSION 2: YUJI VS. YUTA',
          subtitle: 'The Execution — Special Grade Sorcerer',
          description:
            'Confront Yuta Okkotsu and Rika alone. Yuji Itadori only — Sukuna cannot intervene.',
          allowSukuna: false,
          forcedCharacter: 'yuji',
          comingSoon: false
        },
        {
          id: 'mission3',
          chapter: 1,
          number: 3,
          title: 'MISSION 3: CHOSO VS. NAOYA',
          subtitle: 'Blood Manipulation — Death Painting Womb',
          description:
            'Play as Choso against Naoya Zenin. Master Convergence, Piercing Blood, and Plasma Wave.',
          allowSukuna: false,
          forcedCharacter: 'choso',
          comingSoon: false
        },
        {
          id: 'mission4',
          chapter: 1,
          number: 4,
          title: "MISSION 4: YUJI VS. CHOSO",
          subtitle: "The Brothers' Memory — Underground Flashback",
          description:
            'FLASHBACK: Face Choso in the Shibuya subway. Yuji Itadori only — endure his relentless Blood Manipulation.',
          allowSukuna: false,
          forcedCharacter: 'yuji',
          comingSoon: false
        },
        {
          id: 'mission5',
          chapter: 1,
          number: 5,
          title: 'MISSION 5: YUKI TSUKUMO VS. KENJAKU',
          subtitle: 'Star Rage — The Special Grade Confrontation',
          description:
            'Play as Yuki Tsukumo and confront Kenjaku. Master Star Rage Punch chaining and survive his devastating gravity manipulation.',
          allowSukuna: false,
          forcedCharacter: 'yuki',
          comingSoon: false
        },
        {
          id: 'mission6',
          chapter: 2,
          number: 6,
          title: 'MISSION 1: THE UNSEALING',
          subtitle: 'Chapter 2 — Gojo Satoru vs. Ryomen Sukuna',
          description:
            'Gojo is unsealed! Break through Domain Amplification, survive Malevolent Shrine, and stagger Sukuna at 50% HP using Soul Strikes.',
          allowSukuna: false,
          forcedCharacter: 'gojo',
          comingSoon: false
        },
        {
          id: 'mission7',
          chapter: 2,
          number: 7,
          title: 'MISSION 2: THE ADAPTATION',
          subtitle: 'Chapter 2 — Gojo Satoru vs. Sukuna & Mahoraga',
          description:
            'Sukuna summons Mahoraga! Delay its 3-spin adaptation with Soul Strikes—or survive Sukuna learning World Cutting Slash.',
          allowSukuna: false,
          forcedCharacter: 'gojo',
          comingSoon: false
        },
        {
          id: 'mission8',
          chapter: 2,
          number: 8,
          title: 'MISSION 3: MELANCHOLY BATTLE',
          subtitle: 'Chapter 2 — Gojo Satoru vs. Ryomen Sukuna (Part 3)',
          description:
            "Gojo realizes Megumi Fushiguro is Sukuna's vessel. Use Soul Strikes to weaken his hold—and witness the devastating conclusion.",
          allowSukuna: false,
          forcedCharacter: 'gojo',
          comingSoon: false
        },
        {
          id: 'mission_limitless',
          chapter: 'limitless',
          number: 99,
          title: 'MISSION LIMITLESS',
          subtitle: 'LIMITLESS RUSH — Gojo Satoru vs. Ryomen Sukuna',
          description:
            'ENDLESS SURVIVAL: Play as Gojo Satoru with Infinity disabled (Brain Damage). Build Infinity every 200 DMG, chain Limitless into Hollow Purple, and survive Sukuna as long as possible!',
          allowSukuna: false,
          forcedCharacter: 'gojo',
          comingSoon: false
        }
      ];
    }

    loadProgress() {
      try {
        if (!global.localStorage) return;
        const raw = global.localStorage.getItem(PROGRESS_STORAGE_KEY);
        if (!raw) return;
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          this.progress.mission1Completed = !!parsed.mission1Completed;
          this.progress.mission2Unlocked = !!parsed.mission2Unlocked || !!parsed.mission1Completed;
          this.progress.mission2Completed = !!parsed.mission2Completed;
          this.progress.mission3Unlocked = !!parsed.mission3Unlocked || !!parsed.mission2Completed;
          this.progress.mission3Completed = !!parsed.mission3Completed;
          this.progress.mission4Unlocked = !!parsed.mission4Unlocked || !!parsed.mission3Completed;
          this.progress.mission4Completed = !!parsed.mission4Completed;
          this.progress.mission5Unlocked = !!parsed.mission5Unlocked || !!parsed.mission4Completed;
          this.progress.mission5Completed = !!parsed.mission5Completed;
          this.progress.mission6Completed = !!parsed.mission6Completed;
          this.progress.mission7Unlocked = !!parsed.mission7Unlocked || !!parsed.mission6Completed;
          this.progress.mission7Completed = !!parsed.mission7Completed;
          this.progress.mission8Unlocked = !!parsed.mission8Unlocked || !!parsed.mission7Completed;
          this.progress.mission8Completed = !!parsed.mission8Completed;
        }
      } catch (_) {}
    }

    saveProgress() {
      try {
        if (!global.localStorage) return;
        global.localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(this.progress));
      } catch (_) {}
    }

    isMissionUnlocked(missionId) {
      if (missionId === 'mission1' || missionId === 'mission6' || missionId === 'mission_limitless') return true;
      if (missionId === 'mission2') return this.progress.mission2Unlocked;
      if (missionId === 'mission3') return this.progress.mission3Unlocked;
      if (missionId === 'mission4') return this.progress.mission4Unlocked;
      if (missionId === 'mission5') return this.progress.mission5Unlocked;
      if (missionId === 'mission7') return this.progress.mission7Unlocked;
      if (missionId === 'mission8') return this.progress.mission8Unlocked;
      return false;
    }

    isMissionCompleted(missionId) {
      if (missionId === 'mission1') return this.progress.mission1Completed;
      if (missionId === 'mission2') return this.progress.mission2Completed;
      if (missionId === 'mission3') return this.progress.mission3Completed;
      if (missionId === 'mission4') return this.progress.mission4Completed;
      if (missionId === 'mission5') return this.progress.mission5Completed;
      if (missionId === 'mission6') return this.progress.mission6Completed;
      if (missionId === 'mission7') return this.progress.mission7Completed;
      if (missionId === 'mission8') return this.progress.mission8Completed;
      return false;
    }

    getMissionStatusText(missionId) {
      const m = this.missions ? this.missions.find((item) => item.id === missionId) : null;
      if (m && m.comingSoon) return 'COMING SOON';
      if (this.isMissionCompleted(missionId)) return 'COMPLETED';
      if (this.isMissionUnlocked(missionId)) return 'UNLOCKED';
      return 'LOCKED';
    }

    selectChapter(chapter) {
      if (chapter !== 1 && chapter !== 2 && chapter !== 'limitless') return false;
      this.selectedChapter = chapter;
      if (chapter === 'limitless') {
        this.selectedMissionId = 'mission_limitless';
      } else if (chapter === 2) {
        this.selectedMissionId = 'mission6';
      } else if (chapter === 1 && (this.selectedMissionId === 'mission_limitless' || this.selectedMissionId === 'mission6')) {
        this.selectedMissionId = 'mission1';
      }
      return true;
    }

    getMissionsForChapter(chapter = this.selectedChapter) {
      return this.missions.filter((m) => m.chapter === chapter);
    }

    completeMission(missionId) {
      if (missionId === 'mission1') {
        this.progress.mission1Completed = true;
        this.progress.mission2Unlocked = true;
      } else if (missionId === 'mission2') {
        this.progress.mission2Completed = true;
        this.progress.mission3Unlocked = true;
      } else if (missionId === 'mission3') {
        this.progress.mission3Completed = true;
        this.progress.mission4Unlocked = true;
      } else if (missionId === 'mission4') {
        this.progress.mission4Completed = true;
        this.progress.mission5Unlocked = true;
      } else if (missionId === 'mission5') {
        this.progress.mission5Completed = true;
      } else if (missionId === 'mission6') {
        this.progress.mission6Completed = true;
        this.progress.mission7Unlocked = true;
      } else if (missionId === 'mission7') {
        this.progress.mission7Completed = true;
        this.progress.mission8Unlocked = true;
      } else if (missionId === 'mission8') {
        this.progress.mission8Completed = true;
      }
      this.saveProgress();
    }

    getMission(missionId) {
      return this.missions.find((m) => m.id === missionId) || this.missions[0];
    }

    selectMission(missionId) {
      const m = this.getMission(missionId);
      if (m.comingSoon || !this.isMissionUnlocked(m.id)) return false;
      this.selectedMissionId = m.id;
      return true;
    }

    getSelectedMission() {
      return this.getMission(this.selectedMissionId);
    }
  }

  global.Game = global.Game || {};
  global.Game.MissionManager = MissionManager;
})(window);
